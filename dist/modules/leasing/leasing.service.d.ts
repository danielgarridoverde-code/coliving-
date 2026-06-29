import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateContractDto } from './dto/create-contract.dto';
export declare class LeasingService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    create(dto: CreateContractDto): Promise<any>;
    send(contractId: string): Promise<any>;
    sign(contractId: string, signer: string): Promise<any>;
    /**
     * RM006-010: activation is the trigger point for the whole operational
     * chain — generates PaymentObligations, sets room OCCUPIED, and starts
     * the renewal pipeline. Each effect is a *subscriber* to ContractActivated,
     * not called directly here (see finance-ops & automation listeners).
     */
    activate(contractId: string): Promise<any>;
    /** List + filter for the Contracts List screen. */
    list(status?: string, propertyId?: string, residentId?: string, limit?: number, offset?: number, roomId?: string): Promise<{
        data: any[];
        total: number;
    }>;
    findOne(contractId: string): Promise<any>;
    getRenewalProcess(contractId: string): Promise<any>;
    /**
     * Resident's renewal decision. RENEW -> RenewalApproved (admin can later
     * issue a new contract via create()+activate(), linked via
     * renewal_processes.new_contract_id). NOT_RENEW -> NonRenewalDeclared,
     * which coliving-crm-vacancy listens to in order to open a FUTURE vacancy.
     */
    respondToRenewal(contractId: string, response: 'RENEW' | 'NOT_RENEW'): Promise<any>;
    checkIn(contractId: string, dto: {
        inventory?: unknown;
        notes?: string;
    }): Promise<any>;
    /**
     * On checkout: records the inspection, publishes CheckOutCompleted
     * (consumed by coliving-crm-vacancy to open the vacancy). If damages
     * are found, also publishes PenaltyCreated and inserts a `penalties`
     * row for coliving-finance to bill.
     */
    checkOut(contractId: string, dto: {
        inventory?: unknown;
        damages_found?: boolean;
        settlement?: unknown;
        notes?: string;
    }): Promise<any>;
    cancelContract(id: string, reason?: string): Promise<any>;
    /** Admin pre-programs renewal decision before notifying the resident. */
    setAdminRenewalDecision(contractId: string, decision: 'RENEW' | 'NOT_RENEW'): Promise<any>;
    /** Contracts expiring within the next N days (default 15). */
    getExpiringContracts(days?: number): Promise<any[]>;
    updateContract(id: string, dto: {
        start_date?: string;
        end_date?: string;
        monthly_rent?: number;
        notes?: string;
    }): Promise<any>;
}
