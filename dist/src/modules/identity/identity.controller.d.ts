import { Request } from 'express';
import { IdentityService } from './identity.service';
import { CreateUserDto, GrantModulePermissionDto, LoginDto } from './dto/identity.dto';
export declare class IdentityController {
    private readonly identity;
    constructor(identity: IdentityService);
    login(dto: LoginDto, req: Request): Promise<{
        access_token: string;
    }>;
    logout(auth: string): Promise<{
        ok: boolean;
    }>;
    createUser(dto: CreateUserDto): Promise<any>;
    listUsers(role?: string): Promise<any[]>;
    /** ADMIN can view any user; RESIDENT/PROSPECT only their own (enforced in service). */
    getUser(id: string): Promise<any>;
    setStatus(id: string, status: string): Promise<any>;
    listSessions(id: string): Promise<any[]>;
    grantModulePermission(dto: GrantModulePermissionDto): Promise<any>;
    revokeModulePermission(adminUserId: string, module: string): Promise<{
        ok: boolean;
    }>;
    listModulePermissions(adminUserId?: string): Promise<any[]>;
}
