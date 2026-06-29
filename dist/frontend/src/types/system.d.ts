export interface Setting {
    id: string;
    company_id: string;
    scope_type: string;
    scope_id: string | null;
    key: string;
    value: unknown;
    updated_by: string | null;
    updated_at: string;
}
export interface AutomationRule {
    id: string;
    company_id: string;
    name: string;
    trigger_type: 'EVENT' | 'SCHEDULE';
    trigger_definition: unknown;
    action_sequence: unknown;
    active: boolean;
    created_at: string;
}
export interface WorkflowInstance {
    id: string;
    company_id: string;
    automation_rule_id: string;
    related_entity_type: string | null;
    related_entity_id: string | null;
    current_step: string | null;
    status: string;
    context: unknown;
    started_at: string;
    completed_at: string | null;
}
export interface NotificationItem {
    id: string;
    company_id: string;
    user_id: string;
    title: string | null;
    message: string | null;
    type: string | null;
    priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    channel: 'APP' | 'SMS' | 'EMAIL';
    status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
    sent_at: string | null;
    delivered_at: string | null;
    read_at: string | null;
    created_at: string;
}
export interface FileRecord {
    id: string;
    company_id: string;
    entity_type: string;
    entity_id: string;
    file_name: string | null;
    file_url: string;
    file_type: string | null;
    uploaded_by: string | null;
    uploaded_at: string;
}
