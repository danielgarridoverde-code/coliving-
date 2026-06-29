import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { SystemDatabaseService } from '../database/system-database.service';
import { TenantContext } from './tenant-context';
import { SessionCache } from '../auth/session-cache';

/**
 * Resolves company_id/user_id/role from the bearer JWT into the
 * request-scoped TenantContext, consumed by DatabaseService for RLS.
 *
 * B-016: session validity is cached in-process for 60s to avoid a SYS_PG_POOL
 * round-trip on every authenticated request. Cache is invalidated on logout.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly jwt: JwtService,
    private readonly tenant: TenantContext,
    private readonly sys: SystemDatabaseService,
  ) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    const token = header.slice('Bearer '.length);
    let claims: { company_id: string; sub: string; role: TenantContext['role']; sid?: string };
    try {
      claims = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    if (!claims.sid) {
      throw new UnauthorizedException('Session ended');
    }

    if (!SessionCache.has(claims.sid)) {
      const sessionValid = await this.sys.withSystemClient(async (client) => {
        const { rows } = await client.query<{ ended_at: Date | null }>(`SELECT ended_at FROM sessions WHERE id=$1`, [claims.sid]);
        return rows[0] != null && rows[0].ended_at === null;
      });
      if (!sessionValid) throw new UnauthorizedException('Session ended');
      SessionCache.set(claims.sid);
    }

    this.tenant.companyId = claims.company_id;
    this.tenant.userId = claims.sub;
    this.tenant.role = claims.role;

    next();
  }
}
