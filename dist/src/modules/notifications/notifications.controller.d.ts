import { NotificationsService } from './notifications.service';
export declare class NotificationsController {
    private readonly notifications;
    constructor(notifications: NotificationsService);
    list(status?: string): Promise<any[]>;
    markRead(id: string): Promise<any>;
}
