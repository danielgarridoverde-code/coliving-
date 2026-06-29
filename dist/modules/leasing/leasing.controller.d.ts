import { LeasingService } from './leasing.service';
import { CreateContractDto } from './dto/create-contract.dto';
export declare class LeasingController {
    private readonly leasing;
    constructor(leasing: LeasingService);
    create(dto: CreateContractDto): Promise<any>;
    list(status?: string, propertyId?: string, residentId?: string, limit?: string, offset?: string, roomId?: string): Promise<{
        data: any[];
        total: number;
    }>;
    expiring(days?: string): Promise<any[]>;
    findOne(id: string): Promise<any>;
    send(id: string): Promise<any>;
    sign(id: string, signer: string): Promise<any>;
    activate(id: string): Promise<any>;
    renewalProcess(id: string): Promise<any>;
    renew(id: string, response: 'RENEW' | 'NOT_RENEW'): Promise<any>;
    setRenewalDecision(id: string, decision: 'RENEW' | 'NOT_RENEW'): Promise<any>;
    cancel(id: string, reason?: string): Promise<any>;
    update(id: string, dto: {
        start_date?: string;
        end_date?: string;
        monthly_rent?: number;
    }): Promise<any>;
    checkIn(id: string, dto: {
        inventory?: unknown;
        notes?: string;
    }): Promise<any>;
    checkOut(id: string, dto: {
        inventory?: unknown;
        damages_found?: boolean;
        settlement?: unknown;
        notes?: string;
    }): Promise<any>;
}
