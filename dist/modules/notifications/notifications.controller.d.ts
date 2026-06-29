import { NotificationsService } from './notifications.service';
export declare class NotificationsController {
    private readonly notifications;
    constructor(notifications: NotificationsService);
    list(status?: string): Promise<any[]>;
    markRead(id: string): Promise<any>;
    send(dto: {
        user_id: string;
        title: string;
        message?: string;
        priority?: string;
    }): Promise<any>;
    broadcast(dto: {
        title: string;
        message?: string;
        priority?: string;
        property_id?: string;
    }): Promise<{
        sent: number;
    }>;
}
