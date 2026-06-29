import { NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { Pool } from 'pg';
import { TenantContext } from './tenant-context';
/**
 * Resolves company_id/user_id/role from the bearer JWT into the
 * request-scoped TenantContext, consumed by DatabaseService for RLS.
 */
export declare class TenantMiddleware implements NestMiddleware {
    private readonly jwt;
    private readonly tenant;
    private readonly pool;
    constructor(jwt: JwtService, tenant: TenantContext, pool: Pool);
    use(req: Request, _res: Response, next: NextFunction): Promise<void>;
}
