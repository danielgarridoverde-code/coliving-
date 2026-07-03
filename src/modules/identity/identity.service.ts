import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { PinRateLimiter } from '../../common/auth/pin-rate-limiter.service';
import { SessionCache } from '../../common/auth/session-cache';
import { EmailService } from '../../common/email/email.service';
import { randomBytes } from 'crypto';
import {
  ChangePinDto, ClaimAccountDto, CreateUserDto, GrantModulePermissionDto,
  LoginDto, RequestPinResetDto, ResetPinDto, UpdateProfileDto,
} from './dto/identity.dto';

const BASE_URL = process.env.APP_BASE_URL ?? 'https://coliving-production.up.railway.app';

@Injectable()
export class IdentityService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly jwt: JwtService,
    private readonly rateLimiter: PinRateLimiter,
    private readonly email: EmailService,
  ) {}

  /** Login — no tenant context yet, uses system_worker to locate user across companies. */
  async login(dto: LoginDto, meta: { ip?: string; userAgent?: string }) {
    this.rateLimiter.check(dto.username);

    return this.db.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT u.id, u.company_id, u.role, u.pin_hash, u.first_name, u.last_name,
                r.id AS resident_id, rm.name AS room_name
           FROM users u
           LEFT JOIN residents r ON r.user_id = u.id AND r.deleted_at IS NULL
           LEFT JOIN rooms rm ON rm.id = r.room_id
          WHERE u.username=$1 AND u.status='ACTIVE' AND u.deleted_at IS NULL
          ORDER BY u.last_login DESC NULLS LAST, u.created_at DESC LIMIT 1`,
        [dto.username],
      );
      const user = rows[0];
      if (!user || !user.pin_hash) {
        this.rateLimiter.recordFailure(dto.username);
        throw new UnauthorizedException('Invalid credentials');
      }

      const { rows: check } = await client.query(`SELECT crypt($1, $2) = $2 AS valid`, [dto.pin, user.pin_hash]);
      if (!check[0].valid) {
        this.rateLimiter.recordFailure(dto.username);
        throw new UnauthorizedException('Invalid credentials');
      }

      this.rateLimiter.recordSuccess(dto.username);
      await client.query(`UPDATE users SET last_login=now() WHERE id=$1`, [user.id]);

      const { rows: session } = await client.query(
        `INSERT INTO sessions (user_id, ip, browser) VALUES ($1,$2,$3) RETURNING id`,
        [user.id, meta.ip ?? null, meta.userAgent ?? null],
      );

      const access_token = this.jwt.sign({ sub: user.id, company_id: user.company_id, role: user.role, sid: session[0].id });
      return {
        access_token,
        role: user.role,
        first_name: user.first_name ?? null,
        resident_id: user.resident_id ?? null,
        room_name: user.room_name ?? null,
      };
    });
  }

  async logout(token?: string) {
    if (!token) return { ok: true };
    const claims = this.jwt.decode(token) as unknown as { sid?: string } | null;
    if (!claims?.sid) return { ok: true };

    SessionCache.invalidate(claims.sid);
    await this.db.withSystemClient(async (client) => {
      await client.query(`UPDATE sessions SET ended_at=now() WHERE id=$1 AND ended_at IS NULL`, [claims!.sid]);
    });
    return { ok: true };
  }

  /** Admin generates a one-time claim link for an existing resident. */
  async generateClaimToken(userId: string) {
    return this.db.withSystemClient(async (client) => {
      const { rows: userRows } = await client.query(
        `SELECT id, company_id, first_name, last_name, email FROM users WHERE id=$1 AND deleted_at IS NULL`,
        [userId],
      );
      if (!userRows[0]) throw new NotFoundException('User not found');
      const user = userRows[0];

      // Invalidate old unused tokens
      await client.query(
        `UPDATE account_claim_tokens SET expires_at=now() WHERE user_id=$1 AND claimed_at IS NULL`,
        [userId],
      );

      const token = randomBytes(32).toString('hex');
      await client.query(
        `INSERT INTO account_claim_tokens (user_id, token) VALUES ($1, $2)`,
        [userId, token],
      );

      const claimUrl = `${BASE_URL}/claim-V1F.html?token=${token}`;

      if (user.email) {
        await this.email.send({
          to: user.email,
          subject: `LoLô Co-Living — Activa tu cuenta, ${user.first_name}`,
          html: this.email.welcomeHtml(user.first_name ?? 'Residente', claimUrl),
        });
      }

      return { token, claim_url: claimUrl, email_sent: !!user.email };
    });
  }

  /** Public — returns user's display name from claim token (no auth). */
  async getClaimTokenInfo(token: string) {
    return this.db.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT u.first_name, u.last_name, rm.name AS room_name, act.expires_at, act.claimed_at
           FROM account_claim_tokens act
           JOIN users u ON u.id = act.user_id
           LEFT JOIN residents r ON r.user_id = u.id AND r.deleted_at IS NULL
           LEFT JOIN rooms rm ON rm.id = r.room_id
          WHERE act.token=$1`,
        [token],
      );
      if (!rows[0]) throw new NotFoundException('Invalid link');
      if (rows[0].claimed_at) throw new BadRequestException('This link has already been used');
      if (new Date(rows[0].expires_at) < new Date()) throw new BadRequestException('This link has expired');
      return { first_name: rows[0].first_name, last_name: rows[0].last_name, room_name: rows[0].room_name };
    });
  }

  /** Public — resident sets their email, phone, and PIN via claim token. Returns JWT (auto-login). */
  async claimAccount(dto: ClaimAccountDto) {
    return this.db.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT act.id, act.user_id, act.expires_at, act.claimed_at, u.company_id, u.role, u.first_name, u.last_name
           FROM account_claim_tokens act
           JOIN users u ON u.id = act.user_id
          WHERE act.token=$1`,
        [dto.token],
      );
      if (!rows[0]) throw new NotFoundException('Invalid link');
      if (rows[0].claimed_at) throw new BadRequestException('This link has already been used');
      if (new Date(rows[0].expires_at) < new Date()) throw new BadRequestException('Link expired');

      const { id: tokenId, user_id, company_id, role, first_name } = rows[0];

      // Build username from email (local part) if not set
      const emailLocal = dto.email.split('@')[0].toLowerCase().replace(/[^a-z0-9.]/g, '.');

      await client.query(
        `UPDATE users
            SET email=$1,
                phone=COALESCE($2, phone),
                username=CASE WHEN username IS NULL OR username='' THEN $3 ELSE username END,
                pin_hash=crypt($4, gen_salt('bf')),
                status='ACTIVE'
          WHERE id=$5`,
        [dto.email, dto.phone ?? null, emailLocal, dto.pin, user_id],
      );

      await client.query(
        `UPDATE account_claim_tokens SET claimed_at=now() WHERE id=$1`,
        [tokenId],
      );

      const { rows: rRow } = await client.query(
        `SELECT r.id AS resident_id, rm.name AS room_name
           FROM residents r
           LEFT JOIN rooms rm ON rm.id = r.room_id
          WHERE r.user_id=$1 AND r.deleted_at IS NULL LIMIT 1`,
        [user_id],
      );

      const { rows: session } = await client.query(
        `INSERT INTO sessions (user_id, ip, browser) VALUES ($1,NULL,'claim') RETURNING id`,
        [user_id],
      );

      const access_token = this.jwt.sign({ sub: user_id, company_id, role, sid: session[0].id });
      return {
        access_token,
        role,
        first_name: first_name ?? null,
        resident_id: rRow[0]?.resident_id ?? null,
        room_name: rRow[0]?.room_name ?? null,
      };
    });
  }

  /** Public — request a PIN reset link via email or phone number. */
  async requestPinReset(dto: RequestPinResetDto) {
    return this.db.withSystemClient(async (client) => {
      const id = dto.identifier.trim().toLowerCase();
      const { rows } = await client.query(
        `SELECT id, email, phone, first_name FROM users
          WHERE (LOWER(email)=$1 OR phone=$1) AND status='ACTIVE' AND deleted_at IS NULL
          LIMIT 1`,
        [id],
      );

      // Always return 200 even if not found — prevents user enumeration
      if (!rows[0]) return { ok: true, message: 'Si encontramos tu cuenta, recibirás un enlace' };

      const user = rows[0];
      const token = randomBytes(32).toString('hex');
      await client.query(
        `INSERT INTO pin_reset_tokens (user_id, token) VALUES ($1, $2)`,
        [user.id, token],
      );

      const resetUrl = `${BASE_URL}/reset-pin-V1F.html?token=${token}`;

      if (user.email) {
        await this.email.send({
          to: user.email,
          subject: `LoLô — Cambiar tu PIN de acceso`,
          html: this.email.pinResetHtml(user.first_name ?? 'Residente', resetUrl),
        });
      }

      return { ok: true, message: 'Si encontramos tu cuenta, recibirás un enlace' };
    });
  }

  /** Public — validates reset token and sets new PIN. */
  async resetPin(dto: ResetPinDto) {
    return this.db.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at, u.company_id, u.role
           FROM pin_reset_tokens prt
           JOIN users u ON u.id = prt.user_id
          WHERE prt.token=$1`,
        [dto.token],
      );
      if (!rows[0]) throw new NotFoundException('Invalid link');
      if (rows[0].used_at) throw new BadRequestException('This link has already been used');
      if (new Date(rows[0].expires_at) < new Date()) throw new BadRequestException('Link expired — request a new one');

      const { id: tokenId, user_id } = rows[0];

      await client.query(
        `UPDATE users SET pin_hash=crypt($1, gen_salt('bf')) WHERE id=$2`,
        [dto.pin, user_id],
      );

      await client.query(`UPDATE pin_reset_tokens SET used_at=now() WHERE id=$1`, [tokenId]);

      // Invalidate all sessions
      await client.query(`UPDATE sessions SET ended_at=now() WHERE user_id=$1 AND ended_at IS NULL`, [user_id]);

      return { ok: true };
    });
  }

  /** Resident updates their own profile info. */
  async updateMyProfile(dto: UpdateProfileDto) {
    return this.db.withSystemClient(async (client) => {
      const sets: string[] = [];
      const params: unknown[] = [];
      if (dto.email !== undefined) { params.push(dto.email); sets.push(`email=$${params.length}`); }
      if (dto.phone !== undefined) { params.push(dto.phone); sets.push(`phone=$${params.length}`); }
      if (dto.first_name !== undefined) { params.push(dto.first_name); sets.push(`first_name=$${params.length}`); }
      if (dto.last_name !== undefined) { params.push(dto.last_name); sets.push(`last_name=$${params.length}`); }
      if (sets.length === 0) throw new BadRequestException('No fields to update');
      params.push(this.tenant.userId);
      const { rows } = await client.query(
        `UPDATE users SET ${sets.join(',')} WHERE id=$${params.length}
         RETURNING id, email, phone, first_name, last_name`,
        params,
      );
      return rows[0];
    });
  }

  /** Resident changes their own PIN (requires current PIN). */
  async changePin(dto: ChangePinDto) {
    return this.db.withSystemClient(async (client) => {
      const { rows } = await client.query(
        `SELECT pin_hash FROM users WHERE id=$1`, [this.tenant.userId],
      );
      if (!rows[0]) throw new NotFoundException('User not found');

      const { rows: check } = await client.query(
        `SELECT crypt($1,$2)=$2 AS valid`, [dto.current_pin, rows[0].pin_hash],
      );
      if (!check[0].valid) throw new UnauthorizedException('Current PIN is incorrect');

      await client.query(
        `UPDATE users SET pin_hash=crypt($1, gen_salt('bf')) WHERE id=$2`,
        [dto.new_pin, this.tenant.userId],
      );
      return { ok: true };
    });
  }

  createUser(dto: CreateUserDto) {
    const role: string = dto.role;
    if ((role === 'OWNER' || role === 'ADMIN') && this.tenant.role !== 'OWNER' && this.tenant.role !== 'SYSTEM') {
      throw new ForbiddenException('Only OWNER can create OWNER or ADMIN accounts');
    }
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO users (company_id, username, email, phone, first_name, last_name, role, pin_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7, crypt($8, gen_salt('bf')))
         RETURNING id, company_id, username, email, phone, first_name, last_name, role, status, created_at`,
        [this.tenant.companyId, dto.username ?? null, dto.email ?? null, dto.phone ?? null, dto.first_name ?? null, dto.last_name ?? null, dto.role, dto.pin],
      );
      return rows[0];
    });
  }

  listUsers(role?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions = ['company_id=$1', 'deleted_at IS NULL'];
      if (role) { params.push(role); conditions.push(`role=$${params.length}`); }
      const { rows } = await client.query(
        `SELECT id, company_id, username, email, phone, first_name, last_name, role, status, last_login, created_at FROM users WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`,
        params,
      );
      return rows;
    });
  }

  async getUser(id: string) {
    if (this.tenant.role !== 'ADMIN' && this.tenant.role !== 'OWNER' && id !== this.tenant.userId) {
      throw new ForbiddenException('Cannot view another user\'s account');
    }
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, company_id, username, first_name, last_name, email, phone, role, status, last_login, created_at FROM users WHERE id=$1`,
        [id],
      );
      if (!rows[0]) throw new NotFoundException('User not found');
      return rows[0];
    });
  }

  setUserStatus(id: string, status: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE users SET status=$2 WHERE id=$1 RETURNING id, status`,
        [id, status],
      );
      if (!rows[0]) throw new NotFoundException('User not found');
      return rows[0];
    });
  }

  /** Admin: reset another user's PIN directly. */
  async adminSetPin(userId: string, newPin: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE users SET pin_hash=crypt($1, gen_salt('bf')) WHERE id=$2 AND company_id=$3 RETURNING id`,
        [newPin, userId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('User not found');
      await client.query(`UPDATE sessions SET ended_at=now() WHERE user_id=$1 AND ended_at IS NULL`, [userId]);
      return { ok: true };
    });
  }

  listSessions(userId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT s.* FROM sessions s
           JOIN users u ON u.id = s.user_id
          WHERE s.user_id=$1 AND u.company_id=$2
          ORDER BY s.started_at DESC`,
        [userId, this.tenant.companyId],
      );
      return rows;
    });
  }

  grantModulePermission(dto: GrantModulePermissionDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows: target } = await client.query(`SELECT role FROM users WHERE id=$1`, [dto.admin_user_id]);
      if (!target[0]) throw new NotFoundException('User not found');
      if (target[0].role !== 'ADMIN') throw new ForbiddenException('Module permissions can only be granted to ADMIN users');

      const { rows } = await client.query(
        `INSERT INTO admin_module_permissions (company_id, admin_user_id, module, granted_by)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (company_id, admin_user_id, module) DO NOTHING
         RETURNING id, admin_user_id, module, granted_by, granted_at`,
        [this.tenant.companyId, dto.admin_user_id, dto.module, this.tenant.userId],
      );
      return rows[0] ?? { admin_user_id: dto.admin_user_id, module: dto.module, already_granted: true };
    });
  }

  revokeModulePermission(adminUserId: string, module: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `DELETE FROM admin_module_permissions WHERE admin_user_id=$1 AND module=$2 RETURNING id`,
        [adminUserId, module],
      );
      if (!rows[0]) throw new NotFoundException('Permission grant not found');
      return { ok: true };
    });
  }

  listModulePermissions(adminUserId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: any[] = [];
      let where = '';
      if (adminUserId) { params.push(adminUserId); where = 'WHERE admin_user_id=$1'; }
      const { rows } = await client.query(
        `SELECT id, admin_user_id, module, granted_by, granted_at FROM admin_module_permissions ${where} ORDER BY granted_at DESC`,
        params,
      );
      return rows;
    });
  }
}
