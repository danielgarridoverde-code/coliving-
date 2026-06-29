import { InvestmentService } from './investment.service';
import { CreateAcquisitionDto, CreateCapexDto, CreateFinancingDto, CreateValuationDto, CreateSaleScenarioDto } from './dto/investment.dto';
export declare class InvestmentController {
    private readonly investment;
    constructor(investment: InvestmentService);
    createAcquisition(dto: CreateAcquisitionDto): Promise<any>;
    listAcquisitions(): Promise<any[]>;
    createCapex(dto: CreateCapexDto): Promise<any>;
    listCapex(propertyId?: string): Promise<any[]>;
    createFinancing(dto: CreateFinancingDto): Promise<any>;
    listFinancing(propertyId?: string): Promise<any[]>;
    listDebtService(id: string): Promise<any[]>;
    createValuation(dto: CreateValuationDto): Promise<any>;
    listValuations(id: string): Promise<any[]>;
    createSaleScenario(dto: CreateSaleScenarioDto): Promise<any>;
    listSaleScenarios(id: string): Promise<any[]>;
}
