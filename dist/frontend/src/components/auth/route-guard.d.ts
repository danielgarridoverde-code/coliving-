import type { Role } from '@/types/auth';
interface RouteGuardProps {
    allow: Role[];
    children: React.ReactNode;
}
/**
 * Client-side guard for layouts. Server-side enforcement happens in
 * middleware.ts (token presence) and, ultimately, the backend's RolesGuard —
 * this is UX-level (redirect to the right home, avoid flashing wrong-role UI).
 */
export declare function RouteGuard({ allow, children }: RouteGuardProps): any;
export {};
