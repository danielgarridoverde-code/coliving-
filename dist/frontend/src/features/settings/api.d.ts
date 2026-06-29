export interface UpsertSettingInput {
    scope_type: string;
    scope_id?: string;
    key: string;
    value: unknown;
}
export declare const settingsApi: {
    list: (scopeType?: string, scopeId?: string) => any;
    upsert: (input: UpsertSettingInput) => any;
};
