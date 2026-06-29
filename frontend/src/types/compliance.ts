export const PENALTY_TYPES = ['MORA', 'DAMAGE', 'CLEANING', 'EARLY_EXIT', 'RULE_VIOLATION', 'OTHER'] as const;
export type PenaltyType = (typeof PENALTY_TYPES)[number];

export const PENALTY_STATUSES = ['PENDING', 'NOTIFIED', 'ACCEPTED', 'APPEALED', 'PAID', 'CLOSED'] as const;
export type PenaltyStatus = (typeof PENALTY_STATUSES)[number];

export interface Penalty {
  id: string;
  company_id: string;
  contract_id: string;
  resident_id: string;
  type: PenaltyType;
  amount: string | number;
  reason: string;
  evidence_file_id: string | null;
  responsible_user_id: string;
  status: PenaltyStatus;
  created_at: string;
  contract_number?: string;
  property_id?: string;
  room_id?: string;
  property_name?: string;
  room_name?: string;
  resident_first_name?: string | null;
  resident_last_name?: string | null;
}

export interface Warning {
  id: string;
  company_id: string;
  resident_id: string;
  rule_id: string | null;
  level: number;
  description: string | null;
  issued_by: string | null;
  expires_at: string;
  notified_at: string | null;
  created_at: string;
  is_active?: boolean;
  resident_first_name?: string | null;
  resident_last_name?: string | null;
  rule_type?: string | null;
  rule_description?: string | null;
}

export interface Strike {
  id: string;
  company_id: string;
  resident_id: string;
  contract_id: string | null;
  reason: string;
  rule_id: string | null;
  issued_by: string;
  notified_at: string | null;
  created_at: string;
  strike_count?: number;
  resident_first_name?: string | null;
  resident_last_name?: string | null;
  issued_by_first_name?: string | null;
  issued_by_last_name?: string | null;
  rule_type?: string | null;
}

export interface Rule {
  id: string;
  company_id: string;
  type: string;
  description: string;
}
