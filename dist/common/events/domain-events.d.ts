/**
 * Canonical domain event names — must match Event Model spec.
 * Every module publishes via DomainEventBus.publish(name, envelope).
 */
export declare enum DomainEvent {
    PROSPECT_CREATED = "ProspectCreated",
    PROSPECT_SCORED = "ProspectScored",
    PROSPECT_VISIT_SCHEDULED = "ProspectVisitScheduled",
    PROSPECT_VISIT_COMPLETED = "ProspectVisitCompleted",
    PROSPECT_APPROVED = "ProspectApproved",
    PROSPECT_REJECTED = "ProspectRejected",
    REFERRAL_CREATED = "ReferralCreated",
    WAITLIST_ENTRY_ADDED = "WaitlistEntryAdded",
    CONTRACT_GENERATED = "ContractGenerated",
    CONTRACT_SENT = "ContractSent",
    CONTRACT_SIGNED = "ContractSigned",
    CONTRACT_ACTIVATED = "ContractActivated",
    RENEWAL_WINDOW_OPENED = "RenewalWindowOpened",
    RESIDENT_RENEWAL_RESPONSE_RECEIVED = "ResidentRenewalResponseReceived",
    RENEWAL_APPROVED = "RenewalApproved",
    RENEWAL_REJECTED = "RenewalRejected",
    NON_RENEWAL_DECLARED = "NonRenewalDeclared",
    CHECK_IN_COMPLETED = "CheckInCompleted",
    CHECK_OUT_COMPLETED = "CheckOutCompleted",
    RESIDENT_ACTIVATED = "ResidentActivated",
    RESIDENT_EGRESSED = "ResidentEgressed",
    RESIDENT_SUSPENDED = "ResidentSuspended",
    RESIDENT_REACTIVATED = "ResidentReactivated",
    RESIDENT_DOCUMENT_UPLOADED = "ResidentDocumentUploaded",
    BIRTHDAY_REACHED = "BirthdayReached",
    PAYMENT_OBLIGATION_CREATED = "PaymentObligationCreated",
    PAYMENT_DUE_REMINDER = "PaymentDueReminder",
    PAYMENT_RECEIVED = "PaymentReceived",
    PAYMENT_OBLIGATION_OVERDUE = "PaymentObligationOverdue",
    INCOME_RECORDED = "IncomeRecorded",
    EXPENSE_RECORDED = "ExpenseRecorded",
    DEPOSIT_RECEIVED = "DepositReceived",
    DEPOSIT_SETTLED = "DepositSettled",
    RULE_VIOLATION_DETECTED = "RuleViolationDetected",
    WARNING_ISSUED = "WarningIssued",
    PENALTY_CREATED = "PenaltyCreated",
    PENALTY_RESOLVED = "PenaltyResolved",
    RESERVATION_CREATED = "ReservationCreated",
    RESERVATION_CANCELLED = "ReservationCancelled",
    RESERVATION_RELEASED = "ReservationReleased",
    PREMIUM_SLOT_AVAILABLE = "PremiumSlotAvailable",
    PREMIUM_PRIORITY_OFFERED = "PremiumPriorityOffered",
    PREMIUM_PRIORITY_EXPIRED = "PremiumPriorityExpired",
    RESERVATION_STARTING_SOON = "ReservationStartingSoon",
    RESERVATION_ENDING_SOON = "ReservationEndingSoon",
    NO_SHOW_RECORDED = "NoShowRecorded",
    TICKET_CREATED = "TicketCreated",
    TICKET_ASSIGNED = "TicketAssigned",
    TICKET_SLA_BREACHED = "TicketSLABreached",
    TICKET_RESOLVED = "TicketResolved",
    TICKET_CLOSED = "TicketClosed",
    MAINTENANCE_ORDER_COMPLETED = "MaintenanceOrderCompleted",
    RESIDENT_VISIT_REGISTERED = "ResidentVisitRegistered",
    VISIT_ARRIVED = "VisitArrived",
    VISIT_DEPARTED = "VisitDeparted",
    VACANCY_FUTURE_CREATED = "VacancyFutureCreated",
    VACANCY_AVAILABLE = "VacancyAvailable",
    CANDIDATE_INVITED = "CandidateInvited",
    ROOM_RESERVED = "RoomReserved",
    NEW_OCCUPATION = "NewOccupation",
    PROPERTY_ACQUIRED = "PropertyAcquired",
    CAPEX_RECORDED = "CapexRecorded",
    FINANCING_ORIGINATED = "FinancingOriginated",
    FINANCING_REFINANCED = "FinancingRefinanced",
    VALUATION_UPDATED = "ValuationUpdated",
    PERIOD_CLOSED = "PeriodClosed",
    INSIGHT_GENERATED = "InsightGenerated",
    FORECAST_UPDATED = "ForecastUpdated",
    RECOMMENDATION_ISSUED = "RecommendationIssued",
    RECOMMENDATION_APPLIED = "RecommendationApplied"
}
/**
 * Events that contain investment/analytics/property-aggregate data — visible to OWNER only
 * in audit_logs queries. Everything else defaults to 'OPERATIONAL' (visible to ADMIN/RESIDENT
 * for their own resident_id).
 */
export declare const FINANCIAL_AUDIT_EVENTS: Set<DomainEvent>;
export interface EventEnvelope<P = Record<string, unknown>> {
    event_id: string;
    event_type: DomainEvent;
    occurred_at: string;
    company_id: string;
    actor: {
        user_id: string | null;
        role: 'OWNER' | 'ADMIN' | 'RESIDENT' | 'PROSPECT' | 'SYSTEM';
    };
    context: {
        property_id?: string;
        room_id?: string;
        contract_id?: string;
        resident_id?: string;
        prospect_id?: string;
    };
    payload: P;
    correlation_id: string;
}
