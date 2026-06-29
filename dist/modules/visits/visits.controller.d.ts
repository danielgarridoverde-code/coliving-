import { VisitsService } from './visits.service';
export declare class VisitsController {
    private readonly visits;
    constructor(visits: VisitsService);
    listAll(date?: string, status?: string): Promise<any[]>;
    register(id: string, dto: {
        visitor_name: string;
        phone?: string;
        vehicle?: string;
        plate?: string;
        scheduled_at: string;
    }): Promise<any>;
    list(id: string): Promise<any[]>;
    /** Front-desk arrival/departure logging — admin-facing. */
    checkIn(id: string): Promise<any>;
    checkOut(id: string): Promise<any>;
}
