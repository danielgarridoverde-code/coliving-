import { VacancyService } from './vacancy.service';
export declare class VacancyController {
    private readonly vacancy;
    constructor(vacancy: VacancyService);
    list(status?: string, type?: string): Promise<any[]>;
    inviteCandidates(id: string, topN?: number): Promise<{
        vacancy_id: string;
        invited: number;
    }>;
    reserveRoom(id: string, prospectId: string): Promise<{
        vacancy_id: string;
        room_id: any;
        prospect_id: string;
    }>;
}
