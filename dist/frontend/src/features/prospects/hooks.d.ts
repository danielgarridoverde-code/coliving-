export declare const prospectKeys: {
    all: (status?: string) => readonly ["prospects", {
        readonly status: string | undefined;
    }];
    detail: (id: string) => readonly ["prospects", string];
};
export declare function useProspects(status?: string): any;
export declare function useProspect(id: string): any;
export declare function useSetProspectStatus(id: string): any;
export declare function useScheduleVisit(id: string): any;
export declare function useCompleteVisit(prospectId: string): any;
