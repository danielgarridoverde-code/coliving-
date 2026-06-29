import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { decodeJwt, isTokenExpired } from './jwt';
import type { AuthUser, Role } from '@/types/auth';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  _hydrated: boolean;
  setToken: (token: string | null) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  hasRole: (...roles: Role[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      _hydrated: false,
      setToken: (token) => {
        if (!token) {
          set({ token: null, user: null });
          if (typeof document !== 'undefined') document.cookie = 'coliving_session=; Max-Age=0; path=/';
          return;
        }
        set({ token, user: decodeJwt(token) });
        // Mirrored into a cookie (non-sensitive presence flag) so middleware
        // can redirect unauthenticated users before any client JS runs.
        if (typeof document !== 'undefined') {
          document.cookie = `coliving_session=1; path=/; max-age=${60 * 60 * 24 * 7}`;
        }
      },
      logout: () => {
        set({ token: null, user: null });
        if (typeof document !== 'undefined') document.cookie = 'coliving_session=; Max-Age=0; path=/';
      },
      isAuthenticated: () => {
        const { token, user } = get();
        return !!token && !isTokenExpired(user);
      },
      hasRole: (...roles) => {
        const { user } = get();
        return !!user && roles.includes(user.role);
      },
    }),
    {
      name: 'coliving-auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
      onRehydrateStorage: () => (state) => {
        if (state) state._hydrated = true;
      },
    },
  ),
);

/** Home route per role, used after login and by the root redirect. */
export function homeRouteForRole(role: Role | undefined): string {
  switch (role) {
    case 'OWNER':
    case 'ADMIN':
      return '/admin/dashboard';
    case 'RESIDENT':
      return '/portal/dashboard';
    case 'PROSPECT':
      return '/apply/start';
    default:
      return '/login';
  }
}
