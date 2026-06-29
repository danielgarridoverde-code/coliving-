export declare const USER_ROLES: readonly ["OWNER", "ADMIN", "RESIDENT", "PROSPECT", "SYSTEM"];
export type UserRole = (typeof USER_ROLES)[number];
export declare const CREATABLE_ROLES: readonly ["ADMIN", "RESIDENT", "PROSPECT"];
export type CreatableRole = (typeof CREATABLE_ROLES)[number];
export interface User {
    id: string;
    company_id: string;
    username: string | null;
    email: string | null;
    phone: string | null;
    first_name?: string | null;
    last_name?: string | null;
    role: UserRole;
    status: string;
    last_login?: string | null;
    created_at: string;
}
export interface UserSession {
    id: string;
    user_id: string;
    ip: string | null;
    device: string | null;
    browser: string | null;
    started_at: string;
    ended_at: string | null;
}
