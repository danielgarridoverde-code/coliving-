export type Role = 'ADMIN' | 'OWNER' | 'RESIDENT' | 'PROSPECT';

export interface AuthUser {
  sub: string;
  company_id: string;
  role: Role;
  sid: string;
  exp: number;
}

export interface LoginPayload {
  username: string;
  pin: string;
}

export interface LoginResponse {
  access_token: string;
}
