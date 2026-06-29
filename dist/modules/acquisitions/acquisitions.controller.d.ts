import { AcquisitionsService } from './acquisitions.service';
import { CreateAcquisitionDto, UpdateAcquisitionDto, UpsertFinancingDto, UpsertUtilitiesDto, UpsertOpexDto, UpsertMobileHomeParkDto, CreateInspectionZoneDto, CreateInspectionItemDto, UpdateInspectionItemDto, CreateContractorDto, UpdateContractorDto, CreateQuoteRequestDto, UpdateQuoteRequestDto, UpsertLearningDto } from './dto/acquisitions.dto';
export declare class AcquisitionsController {
    private readonly svc;
    constructor(svc: AcquisitionsService);
    list(): Promise<any[]>;
    get(id: string): Promise<any>;
    create(dto: CreateAcquisitionDto): Promise<any>;
    update(id: string, dto: UpdateAcquisitionDto): Promise<any>;
    remove(id: string): Promise<{
        deleted: boolean;
    }>;
    upsertFinancing(id: string, dto: UpsertFinancingDto): Promise<any>;
    upsertUtilities(id: string, dto: UpsertUtilitiesDto): Promise<any>;
    upsertOpex(id: string, dto: UpsertOpexDto): Promise<any>;
    upsertMobileHomePark(id: string, dto: UpsertMobileHomeParkDto): Promise<any>;
    upsertLearning(id: string, dto: UpsertLearningDto): Promise<any>;
    createZone(id: string, dto: CreateInspectionZoneDto): Promise<any>;
    deleteZone(zoneId: string): Promise<{
        deleted: boolean;
    }>;
    createItem(zoneId: string, dto: CreateInspectionItemDto): Promise<any>;
    updateItem(itemId: string, dto: UpdateInspectionItemDto): Promise<any>;
    deleteItem(itemId: string): Promise<{
        deleted: boolean;
    }>;
    uploadPhotos(id: string, files: Express.Multer.File[]): {
        urls: string[];
    };
    listContractors(): Promise<any[]>;
    createContractor(dto: CreateContractorDto): Promise<any>;
    updateContractor(id: string, dto: UpdateContractorDto): Promise<any>;
    deleteContractor(id: string): Promise<{
        deleted: boolean;
    }>;
    createQuote(id: string, dto: CreateQuoteRequestDto): Promise<any>;
    updateQuote(requestId: string, dto: UpdateQuoteRequestDto): Promise<any>;
}
