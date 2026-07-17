export interface Property {
  id: string;
  company_id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  country?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | string;
  created_at: string;
  room_count?: number;
  occupied_count?: number;
  photo_url?: string | null;
}

export interface Room {
  id: string;
  company_id: string;
  property_id: string;
  name: string;
  monthly_rent: string | number;
  deposit_amount: string | number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | string;
  description?: string | null;
  sqm?: number | null;
  capacity?: number | null;
  created_at: string;
  photo_url?: string | null;
}

export interface Place {
  id: string;
  company_id: string;
  property_id: string;
  place_type: 'FACILITY' | 'COMMON_AREA' | 'OUTDOOR_AREA' | 'INFRASTRUCTURE_ZONE' | string;
  name: string;
  status: string;
  description?: string | null;
  sqm?: number | string | null;
  created_at: string;
}

export interface SharedResource {
  id: string;
  company_id: string;
  property_id: string;
  name: string;
  type: string;
  premium_windows?: unknown;
}

export interface ExclusiveResource {
  id: string;
  room_id: string;
  type: string;
  status: string;
}

export interface Reservation {
  id: string;
  company_id: string;
  resource_id: string;
  resident_id: string;
  start_time: string;
  end_time: string;
  is_premium: boolean;
  status: 'RESERVED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED' | 'NO_SHOW' | string;
  created_at: string;
  resource_name?: string;
  resource_type?: string;
  property_id?: string;
  resident_first_name?: string;
  resident_last_name?: string;
}

export interface EquityScore {
  id: string;
  resident_id: string;
  resource_type: string;
  premium_count: number;
  normal_count: number;
  cancellations: number;
  releases: number;
  no_shows: number;
  updated_at: string;
}

export interface Resident {
  id: string;
  user_id: string;
  room_id: string | null;
  status: 'ACTIVE' | 'INACTIVE' | string;
  move_in_date?: string | null;
  move_out_date?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  room_name?: string | null;
  property_id?: string | null;
  property_name?: string | null;
  photo_url?: string | null;
}

export interface ResidentProfile {
  resident: Resident & { birthday?: string | null };
  contracts: Contract[];
  payment_obligations: PaymentObligation[];
  payments: Payment[];
  penalties: Penalty[];
  tickets: Ticket[];
  referral_visits: unknown[];
  renewal_processes: RenewalProcess[];
}

export interface EmergencyContact {
  id: string;
  resident_id: string;
  name: string;
  phone: string;
  relationship?: string | null;
  is_primary: boolean;
  created_at: string;
}

export interface Vehicle {
  id: string;
  resident_id: string;
  make?: string | null;
  model?: string | null;
  color?: string | null;
  license_plate: string;
  created_at: string;
}

export interface ResidentDocument {
  id: string;
  company_id: string;
  entity_type: string;
  entity_id: string;
  file_name?: string | null;
  file_url: string;
  file_type?: string | null;
  category?: string | null;
  uploaded_by: string;
  uploaded_at: string;
}

export interface PaymentObligation {
  id: string;
  contract_id: string;
  due_date: string;
  amount_due: string | number;
  amount_paid?: string | number;
  status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED' | string;
  description?: string | null;
  contract_number?: string;
  property_id?: string;
  room_id?: string;
  resident_id?: string;
  property_name?: string;
  room_name?: string;
  resident_user_id?: string;
  resident_first_name?: string;
  resident_last_name?: string;
}

export interface Payment {
  id: string;
  obligation_id?: string | null;
  contract_id: string;
  resident_id: string;
  amount: string | number;
  payment_date: string;
  method: 'CASH' | 'ZELLE' | 'TRANSFER' | 'CARD' | 'OTHER' | string;
  status: string;
  created_at: string;
  contract_number?: string;
  property_id?: string;
  room_id?: string;
  property_name?: string;
  room_name?: string;
  resident_first_name?: string;
  resident_last_name?: string;
  notes?: string | null;
}

export interface Expense {
  id: string;
  property_id: string;
  room_id?: string | null;
  category: 'WATER' | 'ELECTRICITY' | 'INTERNET' | 'CLEANING' | 'REPAIRS' | 'MAINTENANCE' | 'SUPPLIES' | 'OTHER' | string;
  amount: string | number;
  expense_date: string;
  vendor?: string | null;
  created_at: string;
  property_name?: string;
  room_name?: string;
}

export interface Deposit {
  id: string;
  contract_id: string;
  resident_id: string;
  amount: string | number;
  returned_amount?: string | number;
  status: 'PENDING' | 'PARTIAL' | 'COMPLETE' | 'RETAINED' | 'PARTIAL_RETURN' | 'FULL_RETURN' | 'SETTLED' | 'ACKNOWLEDGED' | string;
  created_at: string;
  contract_number?: string;
  property_id?: string;
  room_id?: string;
  property_name?: string;
  room_name?: string;
  resident_first_name?: string;
  resident_last_name?: string;
  deduction_total?: string | number;
  refund_amount?: string | number;
  balance_due?: string | number;
  statement_sent_at?: string | null;
  resident_acknowledged_at?: string | null;
  resident_acknowledgment_name?: string | null;
  notes?: string | null;
}

export interface Penalty {
  id: string;
  contract_id: string;
  resident_id: string;
  type: string;
  amount: string | number;
  reason: string;
  status: string;
  created_at: string;
}

export interface Ticket {
  id: string;
  property_id: string;
  room_id?: string | null;
  place_id?: string | null;
  place_name?: string | null;
  place_type?: string | null;
  resident_id?: string | null;
  category: string;
  title?: string;
  description?: string;
  status: 'NEW' | 'IN_REVIEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | string;
  created_at: string;
}

export interface MaintenanceOrder {
  id: string;
  ticket_id: string;
  responsible?: string | null;
  cost?: string | number | null;
  scheduled_date?: string | null;
  status: 'PENDING' | 'COMPLETED' | string;
  expense_id?: string | null;
  property_id?: string;
  category?: string;
  place_id?: string | null;
  place_name?: string | null;
}

export interface RenewalProcess {
  id: string;
  contract_id: string;
  stage: string;
  resident_response?: string | null;
  admin_decision?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Prospect {
  id: string;
  company_id: string;
  first_name: string;
  last_name: string;
  phone?: string | null;
  email?: string | null;
  dob?: string | null;
  address?: string | null;
  employer?: string | null;
  job_title?: string | null;
  tenure_months?: number | null;
  monthly_income?: string | number | null;
  desired_move_in?: string | null;
  stay_duration_months?: number | null;
  move_reason?: string | null;
  vehicle?: string | null;
  plate?: string | null;
  pets?: boolean;
  smoker?: boolean;
  source?: string | null;
  referred_by_resident_id?: string | null;
  score: number;
  status: ProspectStatus;
  created_at: string;
}

export type ProspectStatus =
  | 'NEW'
  | 'WAITLIST'
  | 'APPROVED_FOR_VISIT'
  | 'VISITED'
  | 'APPROVED'
  | 'REJECTED';

export interface ProspectVisit {
  id: string;
  prospect_id: string;
  scheduled_at: string;
  checkout_at?: string | null;
  interest?: string | null;
  compatibility?: string | null;
  observations?: string | null;
  result?: string | null;
}

export interface Contract {
  id: string;
  company_id: string;
  contract_number: string;
  resident_id: string;
  room_id: string;
  property_id: string;
  start_date: string;
  end_date: string;
  monthly_rent: string | number;
  deposit_amount: string | number;
  status: ContractStatus;
  signed_at?: string | null;
  created_at: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  room_name?: string;
  property_name?: string;
}

export type ContractStatus = 'DRAFT' | 'SENT' | 'SIGNED' | 'ACTIVE' | 'FINISHED' | string;

export interface PropertyAmenity {
  id: string;
  company_id: string;
  property_id: string;
  property_name?: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  access_type: 'LIBRE' | 'DIA' | 'HORA' | string;
  opening_time?: string | null;
  closing_time?: string | null;
  deposit_required: boolean;
  deposit_amount?: string | number | null;
  deposit_policy?: string | null;
  max_daily_bookings: number;
  active: boolean;
  sort_order: number;
  shared_resource_id?: string | null;
  created_at: string;
}

export interface AmenityDayBooking {
  id: string;
  company_id: string;
  amenity_id: string;
  resident_id: string;
  booking_date: string;
  status: 'RESERVED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | string;
  deposit_paid?: string | number | null;
  deposit_returned?: string | number | null;
  notes?: string | null;
  created_at: string;
  amenity_name?: string;
  resident_first_name?: string;
  resident_last_name?: string;
}

export interface AmenityRestriction {
  id: string;
  company_id: string;
  amenity_id: string;
  resident_id: string;
  blocked: boolean;
  reason?: string | null;
  expires_at?: string | null;
  created_at: string;
  resident_first_name?: string;
  resident_last_name?: string;
}

export interface AuditLogEntry {
  id: string;
  user_id: string | null;
  role: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  new_value: Record<string, unknown> | null;
  result: string;
  level: number;
  category: 'OPERATIONAL' | 'FINANCIAL' | string;
  resident_id: string | null;
  created_at: string;
}
