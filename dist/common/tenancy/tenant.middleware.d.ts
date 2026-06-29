import { NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { SystemDatabaseService } from '../database/system-database.service';
import { TenantContext } from './tenant-context';
/**
 * Resolves company_id/user_id/role from the bearer JWT into the
 * request-scoped TenantContext, consumed by DatabaseService for RLS.
 *
 * B-016: session validity is cached in-process for 60s to avoid a SYS_PG_POOL
 * round-trip on every authenticated request. Cache is invalidated on logout.
 */
export declare class TenantMiddleware implements NestMiddleware {
    private readonly jwt;
    private readonly tenant;
    private readonly sys;
    constructor(jwt: JwtService, tenant: TenantContext, sys: SystemDatabaseService);
    use(req: Request, _res: Response, next: NextFunction): Promise<void>;
}
