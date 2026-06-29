import { DatabaseService } from '../../common/database/database.service';
import { CreateAcquisitionDto, UpdateAcquisitionDto, UpsertFinancingDto, UpsertUtilitiesDto, UpsertOpexDto, UpsertMobileHomeParkDto, CreateInspectionZoneDto, CreateInspectionItemDto, UpdateInspectionItemDto, CreateContractorDto, UpdateContractorDto, CreateQuoteRequestDto, UpdateQuoteRequestDto, UpsertLearningDto } from './dto/acquisitions.dto';
export declare class AcquisitionsService {
    private readonly db;
    constructor(db: DatabaseService);
    listAcquisitions(): Promise<any[]>;
    getAcquisition(id: string): Promise<any>;
    createAcquisition(dto: CreateAcquisitionDto): Promise<any>;
    updateAcquisition(id: string, dto: UpdateAcquisitionDto): Promise<any>;
    deleteAcquisition(id: string): Promise<{
        deleted: boolean;
    }>;
    upsertFinancing(acquisitionId: string, dto: UpsertFinancingDto): Promise<any>;
    upsertUtilities(acquisitionId: string, dto: UpsertUtilitiesDto): Promise<any>;
    upsertOpex(acquisitionId: string, dto: UpsertOpexDto): Promise<any>;
    upsertMobileHomePark(acquisitionId: string, dto: UpsertMobileHomeParkDto): Promise<any>;
    createZone(acquisitionId: string, dto: CreateInspectionZoneDto): Promise<any>;
    deleteZone(zoneId: string): Promise<{
        deleted: boolean;
    }>;
    createItem(zoneId: string, dto: CreateInspectionItemDto): Promise<any>;
    updateItem(itemId: string, dto: UpdateInspectionItemDto): Promise<any>;
    deleteItem(itemId: string): Promise<{
        deleted: boolean;
    }>;
    private recomputeBlocksCount;
    listContractors(): Promise<any[]>;
    createContractor(dto: CreateContractorDto): Promise<any>;
    updateContractor(id: string, dto: UpdateContractorDto): Promise<any>;
    deleteContractor(id: string): Promise<{
        deleted: boolean;
    }>;
    createQuoteRequest(acquisitionId: string, dto: CreateQuoteRequestDto): Promise<any>;
    updateQuoteRequest(requestId: string, dto: UpdateQuoteRequestDto): Promise<any>;
    upsertLearning(acquisitionId: string, dto: UpsertLearningDto): Promise<any>;
}
