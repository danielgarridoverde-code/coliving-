-- Seed automation_rules per the Automation Rules specification.
-- Replace :company_id with the target tenant's companies.id.

INSERT INTO automation_rules (company_id, name, trigger_type, trigger_definition, action_sequence) VALUES
(:'company_id', 'Prospect Follow-up Cadence', 'EVENT',
 '{"event": "ProspectCreated"}',
 '[
   {"wait": "2d", "if_status": "NEW", "then": "send_notification", "template": "follow_up_1"},
   {"wait": "5d", "if_status": "NEW", "then": "send_notification", "template": "follow_up_2"},
   {"wait": "10d", "if_status": "NEW", "then": "set_status", "value": "WAITLIST"}
 ]'),

(:'company_id', 'Visit Reminder', 'EVENT',
 '{"event": "ProspectVisitScheduled"}',
 '[
   {"wait_until": "scheduled_at - 24h", "then": "send_notification", "channel": ["EMAIL","SMS"]},
   {"wait_until": "scheduled_at - 1h", "then": "send_notification", "channel": ["SMS"]}
 ]'),

(:'company_id', 'Renewal Pipeline', 'EVENT',
 '{"event": "ContractActivated"}',
 '[
   {"wait_until": "end_date - 60d", "then": "emit_event", "event": "RenewalWindowOpened", "stage": "60D"},
   {"wait_until": "end_date - 30d", "if": "no resident_response", "then": "emit_event", "event": "RenewalWindowOpened", "stage": "30D", "escalate_notification": true},
   {"wait_until": "end_date - 15d", "if": "no resident_response", "then": "notify_admin", "priority": "HIGH"},
   {"wait_until": "end_date - 7d", "if": "no resident_response", "then": "set_response", "value": "NO_RESPONSE", "notify_admin": true}
 ]'),

(:'company_id', 'Rent Collection & Escalation', 'EVENT',
 '{"event": "PaymentObligationCreated"}',
 '[
   {"wait_until": "due_date - 7d", "then": "send_notification", "channel": ["APP"]},
   {"wait_until": "due_date - 3d", "then": "send_notification", "channel": ["APP","EMAIL"]},
   {"wait_until": "due_date", "if": "status != PAID", "then": "send_notification", "channel": ["APP","SMS"]},
   {"wait_until": "due_date + 1d", "if": "status != PAID", "then": "emit_event", "event": "PenaltyCreated", "type": "MORA", "notify": ["APP","SMS","EMAIL"]},
   {"wait_until": "due_date + 5d", "if": "status != PAID", "then": "notify_admin", "priority": "CRITICAL"}
 ]'),

(:'company_id', 'Vacancy Fill Pipeline', 'EVENT',
 '{"event": "VacancyAvailable"}',
 '[
   {"then": "rank_candidates", "sources": ["prospects:APPROVED", "waitlist", "referrals"], "order_by": "score DESC"},
   {"then": "emit_event", "event": "CandidateInvited", "top_n": 3},
   {"wait": "3d", "if": "room still vacant", "then": "expand_invite", "top_n": 10}
 ]'),

(:'company_id', 'Premium Resource Reassignment', 'EVENT',
 '{"event": "PremiumSlotAvailable"}',
 '[
   {"then": "rank_residents_by_equity_score"},
   {"then": "emit_event", "event": "PremiumPriorityOffered", "deadline_minutes": 20},
   {"wait": "20min", "if": "no response", "then": "emit_event", "event": "PremiumPriorityExpired", "recurse": true}
 ]'),

(:'company_id', 'Ticket Triage & SLA', 'EVENT',
 '{"event": "TicketCreated"}',
 '[
   {"then": "set_priority", "by": "category_priority_map"},
   {"then": "auto_assign", "pool": "maintenance_staff"},
   {"wait": "sla_hours[priority]", "if": "status not in [RESOLVED,CLOSED]", "then": "emit_event", "event": "TicketSLABreached", "escalate_priority": true}
 ]'),

(:'company_id', 'Monthly Financial Close', 'SCHEDULE',
 '{"cron": "0 2 1 * *"}',
 '[
   {"then": "emit_event", "event": "PeriodClosed", "period": "previous_month"}
 ]');
