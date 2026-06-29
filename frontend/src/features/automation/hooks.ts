import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { automationApi, type CreateAutomationRuleInput } from './api';

export const automationKeys = {
  rules: (active?: boolean) => ['automation-rules', { active }] as const,
  instances: (status?: string, relatedEntityId?: string) => ['workflow-instances', { status, relatedEntityId }] as const,
};

export function useAutomationRules(active?: boolean) {
  return useQuery({
    queryKey: automationKeys.rules(active),
    queryFn: () => automationApi.listRules(active),
  });
}

export function useCreateAutomationRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAutomationRuleInput) => automationApi.createRule(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['automation-rules'] }),
  });
}

export function useSetRuleActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => automationApi.setRuleActive(id, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['automation-rules'] }),
  });
}

export function useWorkflowInstances(status?: string, relatedEntityId?: string) {
  return useQuery({
    queryKey: automationKeys.instances(status, relatedEntityId),
    queryFn: () => automationApi.listWorkflowInstances(status, relatedEntityId),
  });
}
