import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { CreateEvaluationDto, UpdateEvaluationDto, SaveLineItemsDto, UpdateCatalogItemDto } from './dto/evaluations.dto';
export declare class EvaluationsService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    /** Returns catalog for company, auto-seeding defaults if empty. */
    getCatalog(): Promise<any[]>;
    updateCatalogItem(id: string, dto: UpdateCatalogItemDto): Promise<any>;
    listEvaluations(): Promise<any[]>;
    getEvaluation(id: string): Promise<any>;
    createEvaluation(dto: CreateEvaluationDto): Promise<any>;
    updateEvaluation(id: string, dto: UpdateEvaluationDto): Promise<any>;
    /** Replaces all line items for an evaluation atomically. */
    saveLineItems(id: string, dto: SaveLineItemsDto): Promise<any[]>;
    deleteEvaluation(id: string): Promise<{
        deleted: boolean;
    }>;
}
