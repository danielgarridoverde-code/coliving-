export declare const usersKeys: {
    list: (role?: string) => readonly ["users", string];
    sessions: (id: string) => readonly ["users", string, "sessions"];
};
export declare function useUsers(role?: string): any;
export declare function useCreateUser(): any;
export declare function useSetUserStatus(): any;
export declare function useUserSessions(id: string, enabled?: boolean): any;
