import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { PinRateLimiter } from '../../common/auth/pin-rate-limiter.service';
import { CreateUserDto, GrantModulePermissionDto, LoginDto } from './dto/identity.dto';
export declare class IdentityService {
    private readonly db;
    private readonly tenant;
    private readonly jwt;
    private readonly rateLimiter;
    constructor(db: DatabaseService, tenant: TenantContext, jwt: JwtService, rateLimiter: PinRateLimiter);
    /** No tenant context yet at login time — uses system_worker (BYPASSRLS) to locate the user across companies. */
    login(dto: LoginDto, meta: {
        ip?: string;
        userAgent?: string;
    }): Promise<{
        access_token: string;
    }>;
    /** Ends the session embedded in the JWT (`sid` claim). Token already verified by TenantMiddleware to reach here. */
    logout(token?: string): Promise<{
        ok: boolean;
    }>;
    createUser(dto: CreateUserDto): Promise<any>;
    listUsers(role?: string): Promise<any[]>;
    getUser(id: string): Promise<any>;
    setUserStatus(id: string, status: string): Promise<any>;
    listSessions(userId: string): Promise<any[]>;
    grantModulePermission(dto: GrantModulePermissionDto): Promise<any>;
    revokeModulePermission(adminUserId: string, module: string): Promise<{
        ok: boolean;
    }>;
    listModulePermissions(adminUserId?: string): Promise<any[]>;
}
