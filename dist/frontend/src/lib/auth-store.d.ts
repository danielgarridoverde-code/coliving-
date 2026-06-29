import type { Role } from '@/types/auth';
export declare const useAuthStore: any;
/** Home route per role, used after login and by the root redirect. */
export declare function homeRouteForRole(role: Role | undefined): string;
