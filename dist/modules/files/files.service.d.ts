import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
interface UploadFileDto {
    entity_type: string;
    entity_id: string;
    file_name?: string;
    file_url: string;
    file_type?: string;
    category?: string;
}
export declare class FilesService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    upload(dto: UploadFileDto): Promise<any>;
    list(entityType: string, entityId: string, excludeCategories?: string[]): Promise<any[]>;
}
export {};
