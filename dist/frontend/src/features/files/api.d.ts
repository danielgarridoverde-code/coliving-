export declare const FILE_ENTITY_TYPES: readonly ["PROPERTY", "RESIDENT"];
export interface UploadFileInput {
    entity_type: string;
    entity_id: string;
    file_name?: string;
    file_url: string;
    file_type?: string;
}
export declare const filesApi: {
    list: (entityType: string, entityId: string) => any;
    upload: (input: UploadFileInput) => any;
};
