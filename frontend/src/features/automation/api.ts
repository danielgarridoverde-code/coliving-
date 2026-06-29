import { apiClient } from '@/lib/api-client';
import type { AutomationRule, WorkflowInstance } from '@/types/system';

export const TRIGGER_TYPES = ['EVENT', 'SCHEDULE'] as const;

export interface CreateAutomationRuleInput {
  name: string;
  trigger_type: (typeof TRIGGER_TYPES)[number];
  trigger_definition: unknown;
  action_sequence: unknown;
}

export const automationApi = {
  listRules: (active?: boolean) => {
    const qs = active === undefined ? '' : `?active=${active}`;
    return apiClient.get<AutomationRule[]>(`/automation-rules${qs}`);
  },
  createRule: (input: CreateAutomationRuleInput) => apiClient.post<AutomationRule>('/automation-rules', input),
  setRuleActive: (id: string, active: boolean) => apiClient.patch<AutomationRule>(`/automation-rules/${id}/active`, { active }),
  listWorkflowInstances: (status?: string, relatedEntityId?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (relatedEntityId) params.set('related_entity_id', relatedEntityId);
    const qs = params.toString();
    return apiClient.get<WorkflowInstance[]>(`/workflow-instances${qs ? `?${qs}` : ''}`);
  },
};
