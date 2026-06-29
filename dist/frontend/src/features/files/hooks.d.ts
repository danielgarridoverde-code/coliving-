export declare const filesKeys: {
    list: (entityType: string, entityId: string) => readonly ["files", {
        readonly entityType: string;
        readonly entityId: string;
    }];
};
export declare function useFiles(entityType: string, entityId: string): any;
export declare function useUploadFile(): any;
