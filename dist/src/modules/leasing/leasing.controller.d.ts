import { LeasingService } from './leasing.service';
import { CreateContractDto } from './dto/create-contract.dto';
export declare class LeasingController {
    private readonly leasing;
    constructor(leasing: LeasingService);
    create(dto: CreateContractDto): Promise<any>;
    list(status?: string, propertyId?: string, residentId?: string): Promise<any[]>;
    findOne(id: string): Promise<any>;
    send(id: string): Promise<any>;
    sign(id: string, signer: string): Promise<any>;
    activate(id: string): Promise<any>;
    renewalProcess(id: string): Promise<any>;
    renew(id: string, response: 'RENEW' | 'NOT_RENEW'): Promise<any>;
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
