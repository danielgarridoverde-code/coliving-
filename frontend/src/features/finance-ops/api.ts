import { apiClient } from '@/lib/api-client';
import type { Deposit, Expense, Payment, PaymentObligation } from '@/types/domain';

export interface MoveOutPreview {
  contract_id: string;
  resident_name: string;
  room_name: string | null;
  exit_date: string;
  monthly_rent: number;
  days_in_month: number;
  days_occupied: number;
  prorated_rent: number;
  deposit_id: string | null;
  deposit_amount: number;
  deposit_status: string | null;
}

export const OBLIGATION_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED'] as const;
export const DEPOSIT_STATUSES = ['PENDING', 'PARTIAL', 'COMPLETE', 'RETAINED', 'PARTIAL_RETURN', 'FULL_RETURN'] as const;
export const PAYMENT_METHODS = ['CASH', 'ZELLE', 'TRANSFER', 'CARD', 'OTHER'] as const;
export const EXPENSE_CATEGORIES = [
  'MORTGAGE',
  'PROPERTY_TAX',
  'INSURANCE',
  'HOA',
  'WATER',
  'ELECTRICITY',
  'GAS',
  'INTERNET',
  'TRASH',
  'CLEANING',
  'LANDSCAPING',
  'PEST_CONTROL',
  'REPAIRS',
  'MAINTENANCE',
  'SUPPLIES',
  'ADVERTISING',
  'LEGAL',
  'ACCOUNTING',
  'OTHER',
] as const;

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  MORTGAGE:      'Hipoteca / Mortgage',
  PROPERTY_TAX:  'Impuesto predial / Property Tax',
  INSURANCE:     'Seguro / Insurance',
  HOA:           'HOA',
  WATER:         'Agua / Water',
  ELECTRICITY:   'Electricidad / Electricity',
  GAS:           'Gas',
  INTERNET:      'Internet',
  TRASH:         'Basura / Trash',
  CLEANING:      'Limpieza / Cleaning',
  LANDSCAPING:   'Jardín / Landscaping',
  PEST_CONTROL:  'Control de plagas / Pest Control',
  REPAIRS:       'Reparaciones / Repairs',
  MAINTENANCE:   'Mantenimiento / Maintenance',
  SUPPLIES:      'Suministros / Supplies',
  ADVERTISING:   'Publicidad / Advertising',
  LEGAL:         'Legal',
  ACCOUNTING:    'Contabilidad / Accounting',
  OTHER:         'Otro / Other',
};

export interface RecordPaymentInput {
  obligation_id?: string;
  contract_id: string;
  resident_id: string;
  amount: number;
  payment_date: string;
  method: (typeof PAYMENT_METHODS)[number];
}

export interface CreateExpenseInput {
  property_id: string;
  room_id?: string;
  category: (typeof EXPENSE_CATEGORIES)[number];
  amount: number;
  expense_date: string;
  vendor?: string;
}

export interface Provider {
  id: string;
  name: string;
  phone?: string | null;
  notes?: string | null;
}

export const financeOpsApi = {
  createObligation: (dto: { contract_id: string; due_date: string; amount_due: number; description?: string }) =>
    apiClient.post<PaymentObligation>('/payment-obligations', dto),

  generateMonthlyObligations: (dueDate: string, description?: string) =>
    apiClient.post<{ created: number; skipped: number; total: number }>('/payment-obligations/generate-monthly', { due_date: dueDate, description }),

  listObligations: (contractId?: string, status?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (contractId) params.set('contract_id', contractId);
    if (status) params.set('status', status);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: PaymentObligation[]; total: number }>(`/payment-obligations?${params}`);
  },

  listPayments: (contractId?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (contractId) params.set('contract_id', contractId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Payment[]; total: number }>(`/payments?${params}`);
  },
  recordPayment: (input: RecordPaymentInput) => apiClient.post<Payment>('/payments', input),
  confirmPayment: (id: string) => apiClient.patch<Payment>(`/payments/${id}/confirm`, {}),

  listExpenses: (propertyId?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (propertyId) params.set('property_id', propertyId);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Expense[]; total: number }>(`/expenses?${params}`);
  },
  createExpense: (input: CreateExpenseInput) => apiClient.post<Expense>('/expenses', input),

  // Proveedores (reusables en Gastos)
  listProviders: () => apiClient.get<Provider[]>('/providers'),
  createProvider: (input: { name: string; phone?: string; notes?: string }) =>
    apiClient.post<Provider>('/providers', input),

  listDeposits: (status?: string, limit = 50, offset = 0) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return apiClient.get<{ data: Deposit[]; total: number }>(`/deposits?${params}`);
  },
  getDeposit: (contractId: string) => apiClient.get<Deposit>(`/contracts/${contractId}/deposit`),
  createDeposit: (input: { contract_id: string; amount: number }) =>
    apiClient.post<Deposit>('/deposits', input),
  settleDeposit: (
    contractId: string,
    body: { returned_amount?: number; deduction_items?: { description: string; amount: number }[]; notes?: string },
  ) => apiClient.patch<Deposit>(`/contracts/${contractId}/deposit/settle`, body),
  refundDeposit: (depositId: string, mode: 'FULL' | 'PARTIAL' | 'RETAIN', notes?: string) =>
    apiClient.post<Deposit>(`/deposits/${depositId}/refund`, { mode, notes }),

  revertDeposit: (depositId: string) =>
    apiClient.post<Deposit>(`/deposits/${depositId}/revert`, {}),

  updateDepositAmount: (depositId: string, amount: number) =>
    apiClient.patch<Deposit>(`/deposits/${depositId}/amount`, { amount }),

  moveOutPreview: (contractId: string, exitDate: string) =>
    apiClient.get<MoveOutPreview>(`/contracts/${contractId}/move-out-preview?exit_date=${exitDate}`),
  moveOut: (contractId: string, body: { exit_date: string; charge_source: 'DEPOSIT' | 'RESIDENT' | 'NONE'; extra_deductions?: { description: string; amount: number }[]; notes?: string }) =>
    apiClient.post(`/contracts/${contractId}/move-out`, body),

  getMyDeposit: () =>
    apiClient.get<{ deposit: Deposit & { deduction_total: number; refund_amount: number; balance_due: number; first_name: string; last_name: string; email: string; property_name: string; room_name: string; statement_sent_at: string | null; resident_acknowledged_at: string | null; resident_acknowledgment_name: string | null }; deductions: Array<{ id: string; description: string; category: string; amount: number; created_at: string; created_by_name: string | null }> } | null>('/deposits/me'),

  getDepositStatement: (depositId: string) =>
    apiClient.get<{ deposit: Deposit & { deduction_total: number; refund_amount: number; balance_due: number; first_name: string; last_name: string; email: string; statement_sent_at: string | null; resident_acknowledged_at: string | null; resident_acknowledgment_name: string | null }; deductions: Array<{ id: string; description: string; category: string; amount: number; created_at: string; created_by_name: string | null }> }>(`/deposits/${depositId}/statement`),
  addDeduction: (depositId: string, data: { description: string; category: string; amount: number }) =>
    apiClient.post<{ id: string }>(`/deposits/${depositId}/deductions`, data),
  removeDeduction: (depositId: string, deductionId: string) =>
    apiClient.patch(`/deposits/${depositId}/deductions/${deductionId}/remove`, {}),
  sendStatement: (depositId: string) =>
    apiClient.post<Deposit>(`/deposits/${depositId}/send-statement`, {}),
  acknowledgeDeposit: (depositId: string, fullName: string) =>
    apiClient.post<Deposit>(`/deposits/${depositId}/acknowledge`, { full_name: fullName }),

  updatePayment: (id: string, dto: { amount?: number; payment_date?: string; method?: string }) =>
    apiClient.patch<Payment>(`/payments/${id}`, dto),

  deletePayment: (paymentId: string) =>
    apiClient.delete<{ ok: boolean }>(`/payments/${paymentId}`),

  updateExpense: (id: string, dto: { vendor?: string; amount?: number; category?: string; expense_date?: string }) =>
    apiClient.patch<Expense>(`/expenses/${id}`, dto),

  deleteExpense: (expenseId: string) =>
    apiClient.delete<{ ok: boolean }>(`/expenses/${expenseId}`),
};
