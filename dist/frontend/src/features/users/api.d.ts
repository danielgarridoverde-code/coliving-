import type { CreatableRole } from '@/types/users';
export interface CreateUserInput {
    username?: string;
    email?: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    role: CreatableRole;
    pin: string;
}
export declare const usersApi: {
    list: (role?: string) => any;
    create: (input: CreateUserInput) => any;
    setStatus: (id: string, status: string) => any;
    listSessions: (id: string) => any;
};
