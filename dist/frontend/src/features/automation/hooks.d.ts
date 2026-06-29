export declare const automationKeys: {
    rules: (active?: boolean) => readonly ["automation-rules", {
        readonly active: boolean | undefined;
    }];
    instances: (status?: string, relatedEntityId?: string) => readonly ["workflow-instances", {
        readonly status: string | undefined;
        readonly relatedEntityId: string | undefined;
    }];
};
export declare function useAutomationRules(active?: boolean): any;
export declare function useCreateAutomationRule(): any;
export declare function useSetRuleActive(): any;
export declare function useWorkflowInstances(status?: string, relatedEntityId?: string): any;
