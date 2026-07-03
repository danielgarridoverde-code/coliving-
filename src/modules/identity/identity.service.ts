import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { PinRateLimiter } from '../../common/auth/pin-rate-limiter.service';
import { SessionCache } from '../../common/auth/session-cache';
import { CreateUserDto, GrantModulePermissionDto, LoginDto } from './dto/identity.dto';

@Injectable()
export class IdentityService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly jwt: JwtService,
    private readonly rateLimiter: PinRateLimiter,
  ) {}

  /** No tenant context yet at login time — uses system_worker (BYPASSRLS) to locate the user across companies. */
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

  /** Ends the session embedded in the JWT (`sid` claim). Token already verified by TenantMiddleware to reach here. */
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

  createUser(dto: CreateUserDto) {
    // dto.role is @Body()-bound — untrusted at runtime regardless of the
    // declared union, so check the raw string (a request could send 'OWNER'
    // and the user_role enum would accept it).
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
        `SELECT id, company_id, username, email, phone, role, status, last_login, created_at FROM users WHERE id=$1`,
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
