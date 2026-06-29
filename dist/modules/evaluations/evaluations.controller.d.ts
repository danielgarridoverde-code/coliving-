import { EvaluationsService } from './evaluations.service';
import { CreateEvaluationDto, UpdateEvaluationDto, SaveLineItemsDto, UpdateCatalogItemDto } from './dto/evaluations.dto';
export declare class EvaluationsController {
    private readonly svc;
    constructor(svc: EvaluationsService);
    getCatalog(): Promise<any[]>;
    updateCatalogItem(id: string, dto: UpdateCatalogItemDto): Promise<any>;
    list(): Promise<any[]>;
    get(id: string): Promise<any>;
    create(dto: CreateEvaluationDto): Promise<any>;
    update(id: string, dto: UpdateEvaluationDto): Promise<any>;
    saveLineItems(id: string, dto: SaveLineItemsDto): Promise<any[]>;
    remove(id: string): Promise<{
        deleted: boolean;
    }>;
}
