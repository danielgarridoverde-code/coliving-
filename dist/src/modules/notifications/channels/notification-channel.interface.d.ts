export interface NotificationChannelAdapter {
    send(to: {
        userId: string;
        title: string;
        message: string;
    }): Promise<boolean>;
}
/** Stand-in adapters — log only. Replace with real SMS/Email providers. */
export declare class AppChannelAdapter implements NotificationChannelAdapter {
    send(): Promise<boolean>;
}
export declare class EmailChannelAdapter implements NotificationChannelAdapter {
    send(to: {
        userId: string;
        title: string;
        message: string;
    }): Promise<boolean>;
}
export declare class SmsChannelAdapter implements NotificationChannelAdapter {
    send(to: {
        userId: string;
        title: string;
        message: string;
    }): Promise<boolean>;
}
