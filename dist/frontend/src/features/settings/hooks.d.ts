export declare const settingsKeys: {
    list: (scopeType?: string, scopeId?: string) => readonly ["settings", {
        readonly scopeType: string | undefined;
        readonly scopeId: string | undefined;
    }];
};
export declare function useSettings(scopeType?: string, scopeId?: string): any;
export declare function useUpsertSetting(): any;
