import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
export interface NotifyPayload {
    companyId: string;
    userId: string;
    title: string;
    message: string;
    type?: string;
    email?: string;
}
export declare class NotifyService {
    private readonly db;
    private readonly logger;
    constructor(db: DatabaseService);
    send(payload: NotifyPayload): Promise<void>;
    /** Resolve resident → user and fire notification + optional email. Call inside a DB transaction. */
    notifyResidentViaClient(client: PoolClient, opts: {
        companyId: string;
        residentId: string;
        title: string;
        message: string;
        type?: string;
    }): Promise<void>;
    private sendEmail;
}
