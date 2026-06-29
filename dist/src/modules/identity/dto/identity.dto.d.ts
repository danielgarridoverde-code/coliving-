export declare class LoginDto {
    username: string;
    pin: string;
}
export declare class CreateUserDto {
    username?: string;
    email?: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    role: 'ADMIN' | 'RESIDENT' | 'PROSPECT';
    pin: string;
}
export declare class GrantModulePermissionDto {
    admin_user_id: string;
    module: string;
}
