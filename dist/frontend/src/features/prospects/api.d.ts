export interface ScheduleVisitInput {
    scheduled_at: string;
}
export interface CompleteVisitInput {
    interest?: string;
    compatibility?: string;
    observations?: string;
    result?: string;
}
export declare const prospectsApi: {
    list: (status?: string) => any;
    get: (id: string) => any;
    setStatus: (id: string, status: string, reason?: string) => any;
    scheduleVisit: (id: string, input: ScheduleVisitInput) => any;
    completeVisit: (visitId: string, input: CompleteVisitInput) => any;
};
