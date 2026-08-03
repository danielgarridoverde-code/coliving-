import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financeOpsApi, type CreateExpenseInput, type RecordPaymentInput } from './api';

export const financeOpsKeys = {
  obligations: (contractId?: string, status?: string) => ['payment-obligations', { contractId, status }] as const,
  obligationsPaged: (contractId?: string, status?: string, limit?: number, offset?: number) => ['payment-obligations', 'paged', { contractId, status, limit, offset }] as const,
  payments: (contractId?: string) => ['payments', { contractId }] as const,
  paymentsPaged: (contractId?: string, limit?: number, offset?: number) => ['payments', 'paged', { contractId, limit, offset }] as const,
  expenses: (propertyId?: string) => ['expenses', { propertyId }] as const,
  expensesPaged: (propertyId?: string, limit?: number, offset?: number) => ['expenses', 'paged', { propertyId, limit, offset }] as const,
  deposits: (status?: string) => ['deposits', { status }] as const,
  depositsPaged: (status?: string, limit?: number, offset?: number) => ['deposits', 'paged', { status, limit, offset }] as const,
};

export function useCreateObligation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: { contract_id: string; due_date: string; amount_due: number; description?: string }) =>
      financeOpsApi.createObligation(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment-obligations'] }),
  });
}

export function useGenerateMonthlyObligations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ dueDate, description }: { dueDate: string; description?: string }) =>
      financeOpsApi.generateMonthlyObligations(dueDate, description),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment-obligations'] }),
  });
}

export function useObligations(contractId?: string, status?: string) {
  return useQuery({
    queryKey: financeOpsKeys.obligations(contractId, status),
    queryFn: async () => (await financeOpsApi.listObligations(contractId, status)).data,
  });
}

export function useObligationsPaged(contractId?: string, status?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: financeOpsKeys.obligationsPaged(contractId, status, limit, offset),
    queryFn: () => financeOpsApi.listObligations(contractId, status, limit, offset),
  });
}

export function usePayments(contractId?: string) {
  return useQuery({
    queryKey: financeOpsKeys.payments(contractId),
    queryFn: async () => (await financeOpsApi.listPayments(contractId)).data,
  });
}

export function usePaymentsPaged(contractId?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: financeOpsKeys.paymentsPaged(contractId, limit, offset),
    queryFn: () => financeOpsApi.listPayments(contractId, limit, offset),
  });
}

export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RecordPaymentInput) => financeOpsApi.recordPayment(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['payment-obligations'] });
    },
  });
}

export function useExpenses(propertyId?: string) {
  return useQuery({
    queryKey: financeOpsKeys.expenses(propertyId),
    queryFn: async () => (await financeOpsApi.listExpenses(propertyId)).data,
  });
}

export function useExpensesPaged(propertyId?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: financeOpsKeys.expensesPaged(propertyId, limit, offset),
    queryFn: () => financeOpsApi.listExpenses(propertyId, limit, offset),
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateExpenseInput) => financeOpsApi.createExpense(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['providers'] }); // un proveedor nuevo escrito ya queda registrado
    },
  });
}

// ── Proveedores (reusables en Gastos) ─────────────────────────────────────────
export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: () => financeOpsApi.listProviders(),
  });
}

export function useCreateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; phone?: string; notes?: string }) => financeOpsApi.createProvider(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export function useDeposits(status?: string) {
  return useQuery({
    queryKey: financeOpsKeys.deposits(status),
    queryFn: async () => (await financeOpsApi.listDeposits(status)).data,
  });
}

export function useDepositsPaged(status?: string, limit = 50, offset = 0) {
  return useQuery({
    queryKey: financeOpsKeys.depositsPaged(status, limit, offset),
    queryFn: () => financeOpsApi.listDeposits(status, limit, offset),
  });
}

export function useConfirmPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => financeOpsApi.confirmPayment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payments'] }),
  });
}

export function useMyDeposit() {
  return useQuery({
    queryKey: ['my-deposit'],
    queryFn: () => financeOpsApi.getMyDeposit(),
  });
}

export function useDepositStatement(depositId: string) {
  return useQuery({
    queryKey: ['deposit-statement', depositId],
    queryFn: () => financeOpsApi.getDepositStatement(depositId),
    enabled: !!depositId,
  });
}

export function useAddDeduction(depositId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { description: string; category: string; amount: number }) =>
      financeOpsApi.addDeduction(depositId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] }),
  });
}

export function useRemoveDeduction(depositId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (deductionId: string) => financeOpsApi.removeDeduction(depositId, deductionId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] }),
  });
}

export function useSendStatement(depositId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => financeOpsApi.sendStatement(depositId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deposits'] });
      qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] });
    },
  });
}

export function useAcknowledgeDeposit(depositId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fullName: string) => financeOpsApi.acknowledgeDeposit(depositId, fullName),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deposits'] });
      qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] });
    },
  });
}

export function useCreateDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { contract_id: string; amount: number }) => financeOpsApi.createDeposit(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deposits'] }),
  });
}

export function useRefundDeposit(depositId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ mode, notes }: { mode: 'FULL' | 'PARTIAL' | 'RETAIN'; notes?: string }) =>
      financeOpsApi.refundDeposit(depositId, mode, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deposits'] });
      qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] });
    },
  });
}

export function useRevertDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (depositId: string) => financeOpsApi.revertDeposit(depositId),
    onSuccess: (_d, depositId) => {
      qc.invalidateQueries({ queryKey: ['deposits'] });
      qc.invalidateQueries({ queryKey: ['deposit-statement', depositId] });
    },
  });
}

export function useUpdateDepositAmount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ depositId, amount }: { depositId: string; amount: number }) =>
      financeOpsApi.updateDepositAmount(depositId, amount),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deposits'] }),
  });
}

export function useMoveOutPreview(contractId: string, exitDate: string, enabled: boolean) {
  return useQuery({
    queryKey: ['move-out-preview', contractId, exitDate],
    queryFn: () => financeOpsApi.moveOutPreview(contractId, exitDate),
    enabled: enabled && !!contractId && !!exitDate,
  });
}

export function useMoveOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contractId, ...body }: { contractId: string; exit_date: string; charge_source: 'DEPOSIT' | 'RESIDENT' | 'NONE'; extra_deductions?: { description: string; amount: number }[]; notes?: string }) =>
      financeOpsApi.moveOut(contractId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['residents'] });
      qc.invalidateQueries({ queryKey: ['contracts'] });
      qc.invalidateQueries({ queryKey: ['deposits'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
  });
}

export function useSettleDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      contractId,
      returnedAmount,
      deductionItems,
      notes,
    }: {
      contractId: string;
      returnedAmount?: number;
      deductionItems?: { description: string; amount: number }[];
      notes?: string;
    }) =>
      financeOpsApi.settleDeposit(contractId, {
        returned_amount: returnedAmount,
        deduction_items: deductionItems,
        notes,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deposits'] }),
  });
}

export function useUpdatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: { amount?: number; payment_date?: string; method?: string } }) =>
      financeOpsApi.updatePayment(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['month-detail'] });
      qc.invalidateQueries({ queryKey: ['property-analytics'] });
    },
  });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: { vendor?: string; amount?: number; category?: string; expense_date?: string } }) =>
      financeOpsApi.updateExpense(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['month-detail'] });
      qc.invalidateQueries({ queryKey: ['property-analytics'] });
    },
  });
}

export function useDeletePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) => financeOpsApi.deletePayment(paymentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] });
      qc.invalidateQueries({ queryKey: ['month-detail'] });
      qc.invalidateQueries({ queryKey: ['property-analytics'] });
    },
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expenseId: string) => financeOpsApi.deleteExpense(expenseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['month-detail'] });
      qc.invalidateQueries({ queryKey: ['property-analytics'] });
    },
  });
}
