export declare const notificationsKeys: {
    list: (status?: string) => readonly ["notifications", {
        readonly status: string | undefined;
    }];
};
export declare function useNotifications(status?: string): any;
export declare function useMarkNotificationRead(): any;
