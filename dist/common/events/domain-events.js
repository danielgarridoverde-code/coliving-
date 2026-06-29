"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FINANCIAL_AUDIT_EVENTS = exports.DomainEvent = void 0;
/**
 * Canonical domain event names — must match Event Model spec.
 * Every module publishes via DomainEventBus.publish(name, envelope).
 */
var DomainEvent;
(function (DomainEvent) {
    // CRM
    DomainEvent["PROSPECT_CREATED"] = "ProspectCreated";
    DomainEvent["PROSPECT_SCORED"] = "ProspectScored";
    DomainEvent["PROSPECT_VISIT_SCHEDULED"] = "ProspectVisitScheduled";
    DomainEvent["PROSPECT_VISIT_COMPLETED"] = "ProspectVisitCompleted";
    DomainEvent["PROSPECT_APPROVED"] = "ProspectApproved";
    DomainEvent["PROSPECT_REJECTED"] = "ProspectRejected";
    DomainEvent["REFERRAL_CREATED"] = "ReferralCreated";
    DomainEvent["WAITLIST_ENTRY_ADDED"] = "WaitlistEntryAdded";
    // Leasing
    DomainEvent["CONTRACT_GENERATED"] = "ContractGenerated";
    DomainEvent["CONTRACT_SENT"] = "ContractSent";
    DomainEvent["CONTRACT_SIGNED"] = "ContractSigned";
    DomainEvent["CONTRACT_ACTIVATED"] = "ContractActivated";
    DomainEvent["RENEWAL_WINDOW_OPENED"] = "RenewalWindowOpened";
    DomainEvent["RESIDENT_RENEWAL_RESPONSE_RECEIVED"] = "ResidentRenewalResponseReceived";
    DomainEvent["RENEWAL_APPROVED"] = "RenewalApproved";
    DomainEvent["RENEWAL_REJECTED"] = "RenewalRejected";
    DomainEvent["NON_RENEWAL_DECLARED"] = "NonRenewalDeclared";
    DomainEvent["CHECK_IN_COMPLETED"] = "CheckInCompleted";
    DomainEvent["CHECK_OUT_COMPLETED"] = "CheckOutCompleted";
    // Residency
    DomainEvent["RESIDENT_ACTIVATED"] = "ResidentActivated";
    DomainEvent["RESIDENT_EGRESSED"] = "ResidentEgressed";
    DomainEvent["RESIDENT_SUSPENDED"] = "ResidentSuspended";
    DomainEvent["RESIDENT_REACTIVATED"] = "ResidentReactivated";
    DomainEvent["RESIDENT_DOCUMENT_UPLOADED"] = "ResidentDocumentUploaded";
    DomainEvent["BIRTHDAY_REACHED"] = "BirthdayReached";
    // Finance ops
    DomainEvent["PAYMENT_OBLIGATION_CREATED"] = "PaymentObligationCreated";
    DomainEvent["PAYMENT_DUE_REMINDER"] = "PaymentDueReminder";
    DomainEvent["PAYMENT_RECEIVED"] = "PaymentReceived";
    DomainEvent["PAYMENT_OBLIGATION_OVERDUE"] = "PaymentObligationOverdue";
    DomainEvent["INCOME_RECORDED"] = "IncomeRecorded";
    DomainEvent["EXPENSE_RECORDED"] = "ExpenseRecorded";
    DomainEvent["DEPOSIT_RECEIVED"] = "DepositReceived";
    DomainEvent["DEPOSIT_SETTLED"] = "DepositSettled";
    // Compliance
    DomainEvent["RULE_VIOLATION_DETECTED"] = "RuleViolationDetected";
    DomainEvent["WARNING_ISSUED"] = "WarningIssued";
    DomainEvent["PENALTY_CREATED"] = "PenaltyCreated";
    DomainEvent["PENALTY_RESOLVED"] = "PenaltyResolved";
    // Shared resources
    DomainEvent["RESERVATION_CREATED"] = "ReservationCreated";
    DomainEvent["RESERVATION_CANCELLED"] = "ReservationCancelled";
    DomainEvent["RESERVATION_RELEASED"] = "ReservationReleased";
    DomainEvent["PREMIUM_SLOT_AVAILABLE"] = "PremiumSlotAvailable";
    DomainEvent["PREMIUM_PRIORITY_OFFERED"] = "PremiumPriorityOffered";
    DomainEvent["PREMIUM_PRIORITY_EXPIRED"] = "PremiumPriorityExpired";
    DomainEvent["RESERVATION_STARTING_SOON"] = "ReservationStartingSoon";
    DomainEvent["RESERVATION_ENDING_SOON"] = "ReservationEndingSoon";
    DomainEvent["NO_SHOW_RECORDED"] = "NoShowRecorded";
    // Operations
    DomainEvent["TICKET_CREATED"] = "TicketCreated";
    DomainEvent["TICKET_ASSIGNED"] = "TicketAssigned";
    DomainEvent["TICKET_SLA_BREACHED"] = "TicketSLABreached";
    DomainEvent["TICKET_RESOLVED"] = "TicketResolved";
    DomainEvent["TICKET_CLOSED"] = "TicketClosed";
    DomainEvent["MAINTENANCE_ORDER_COMPLETED"] = "MaintenanceOrderCompleted";
    // Visits
    DomainEvent["RESIDENT_VISIT_REGISTERED"] = "ResidentVisitRegistered";
    DomainEvent["VISIT_ARRIVED"] = "VisitArrived";
    DomainEvent["VISIT_DEPARTED"] = "VisitDeparted";
    // Vacancy
    DomainEvent["VACANCY_FUTURE_CREATED"] = "VacancyFutureCreated";
    DomainEvent["VACANCY_AVAILABLE"] = "VacancyAvailable";
    DomainEvent["CANDIDATE_INVITED"] = "CandidateInvited";
    DomainEvent["ROOM_RESERVED"] = "RoomReserved";
    DomainEvent["NEW_OCCUPATION"] = "NewOccupation";
    // Investment finance
    DomainEvent["PROPERTY_ACQUIRED"] = "PropertyAcquired";
    DomainEvent["CAPEX_RECORDED"] = "CapexRecorded";
    DomainEvent["FINANCING_ORIGINATED"] = "FinancingOriginated";
    DomainEvent["FINANCING_REFINANCED"] = "FinancingRefinanced";
    DomainEvent["VALUATION_UPDATED"] = "ValuationUpdated";
    DomainEvent["PERIOD_CLOSED"] = "PeriodClosed";
    // Intelligence
    DomainEvent["INSIGHT_GENERATED"] = "InsightGenerated";
    DomainEvent["FORECAST_UPDATED"] = "ForecastUpdated";
    DomainEvent["RECOMMENDATION_ISSUED"] = "RecommendationIssued";
    DomainEvent["RECOMMENDATION_APPLIED"] = "RecommendationApplied";
})(DomainEvent || (exports.DomainEvent = DomainEvent = {}));
/**
 * Events that contain investment/analytics/property-aggregate data — visible to OWNER only
 * in audit_logs queries. Everything else defaults to 'OPERATIONAL' (visible to ADMIN/RESIDENT
 * for their own resident_id).
 */
exports.FINANCIAL_AUDIT_EVENTS = new Set([
    DomainEvent.INCOME_RECORDED,
    DomainEvent.EXPENSE_RECORDED,
    DomainEvent.PROPERTY_ACQUIRED,
    DomainEvent.CAPEX_RECORDED,
    DomainEvent.FINANCING_ORIGINATED,
    DomainEvent.FINANCING_REFINANCED,
    DomainEvent.VALUATION_UPDATED,
    DomainEvent.PERIOD_CLOSED,
    DomainEvent.INSIGHT_GENERATED,
    DomainEvent.FORECAST_UPDATED,
    DomainEvent.RECOMMENDATION_ISSUED,
    DomainEvent.RECOMMENDATION_APPLIED,
]);
//# sourceMappingURL=domain-events.js.map