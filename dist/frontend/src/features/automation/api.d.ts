export declare const TRIGGER_TYPES: readonly ["EVENT", "SCHEDULE"];
export interface CreateAutomationRuleInput {
    name: string;
    trigger_type: (typeof TRIGGER_TYPES)[number];
    trigger_definition: unknown;
    action_sequence: unknown;
}
export declare const automationApi: {
    listRules: (active?: boolean) => any;
    createRule: (input: CreateAutomationRuleInput) => any;
    setRuleActive: (id: string, active: boolean) => any;
    listWorkflowInstances: (status?: string, relatedEntityId?: string) => any;
};
