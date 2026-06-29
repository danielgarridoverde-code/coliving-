export interface NotificationPayload {
    userId: string;
    email?: string;
    title: string;
    message: string;
}
export interface NotificationChannelAdapter {
    send(payload: NotificationPayload): Promise<boolean>;
}
export declare class AppChannelAdapter implements NotificationChannelAdapter {
    send(): Promise<boolean>;
}
/** Sends via SMTP when env vars are present; falls back to console.log in dev. */
export declare class EmailChannelAdapter implements NotificationChannelAdapter {
    private transporter;
    private readonly from;
    constructor();
    send(payload: NotificationPayload): Promise<boolean>;
}
export declare class SmsChannelAdapter implements NotificationChannelAdapter {
    send(payload: NotificationPayload): Promise<boolean>;
}
