import { FilesService } from './files.service';
export declare class FilesController {
    private readonly files;
    constructor(files: FilesService);
    upload(dto: {
        entity_type: string;
        entity_id: string;
        file_name?: string;
        file_url: string;
        file_type?: string;
    }): Promise<any>;
    list(entityType: string, entityId: string): Promise<any[]>;
}
