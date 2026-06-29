import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateAcquisitionDto, CreateCapexDto, CreateFinancingDto, CreateValuationDto, CreateSaleScenarioDto } from './dto/investment.dto';
export declare class InvestmentService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    createAcquisition(dto: CreateAcquisitionDto): Promise<any>;
    listAcquisitions(): Promise<any[]>;
    createCapex(dto: CreateCapexDto): Promise<any>;
    listCapex(propertyId?: string): Promise<any[]>;
    createFinancing(dto: CreateFinancingDto): Promise<any>;
    listFinancing(propertyId?: string): Promise<any[]>;
    listDebtService(financingId: string): Promise<any[]>;
    createValuation(dto: CreateValuationDto): Promise<any>;
    listValuations(propertyId: string): Promise<any[]>;
    createSaleScenario(dto: CreateSaleScenarioDto): Promise<any>;
    listSaleScenarios(propertyId: string): Promise<any[]>;
}
