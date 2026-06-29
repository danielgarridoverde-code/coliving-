-- Seed correlation_rules per the Correlation Rules specification (D16).
-- Replace :company_id with the target tenant's companies.id.

INSERT INTO correlation_rules (company_id, name, triggers_on, causal_link_to, insight_template) VALUES

(:'company_id', 'NOI Decline Diagnosis',
 '{"event": "PeriodClosed", "condition": "noi[period] < noi[period-1] * 0.9"}',
 '["vacancies(status=OPEN, property_id)", "expenses(category, property_id, period)", "penalties(status=PENDING)"]',
 '{
   "category": "FINANCIAL",
   "finding": "NOI for {property} dropped {pct}% in {period}",
   "cause": "Driven by {n_vacant_days} vacant room-days and ${capex_unplanned} unplanned CAPEX/repairs",
   "forecast": "At current trend, cash flow turns negative within {n} months",
   "recommendation": "Prioritize filling {room} (vacant {days}d) or defer non-critical CAPEX to next quarter",
   "severity": "WARNING"
 }'),

(:'company_id', 'Chronic Late Payment Pattern',
 '{"event": "PaymentObligationOverdue", "condition": "count(overdue, resident, last 3 periods) >= 2"}',
 '["payments(resident_id)", "penalties(resident_id, type=MORA)"]',
 '{
   "category": "OPERATIONAL",
   "finding": "{resident} has been late {n} of last 3 payments",
   "cause": "Pattern of late payment, total accrued mora ${amount}",
   "forecast": "Risk of continued non-payment / potential non-renewal candidate",
   "recommendation": "Flag for non-renewal review or propose payment plan",
   "severity": "WARNING"
 }'),

(:'company_id', 'Payback Milestone Reached',
 '{"event": "PeriodClosed", "condition": "cumulative_cash_flow >= total_initial_investment"}',
 '["financial_metric_snapshots(property_id)"]',
 '{
   "category": "FINANCIAL",
   "finding": "{property} has reached full payback as of {period}",
   "cause": "Cumulative cash flow of ${cum_cf} now covers initial investment of ${investment}",
   "forecast": "All future cash flow is net profit; ROI will accelerate",
   "recommendation": "Evaluate refinance to unlock equity for next acquisition",
   "severity": "INFO"
 }'),

(:'company_id', 'Refinance / Acquisition Capacity',
 '{"event": "ValuationUpdated", "condition": "equity_value / market_value >= ltv_threshold (settings)"}',
 '["property_valuations", "financing_arrangements", "portfolio_snapshots"]',
 '{
   "category": "FINANCIAL",
   "finding": "{property} equity has crossed the refinance threshold (${equity_value})",
   "cause": "Appreciation of ${appreciation} since acquisition plus principal paydown",
   "forecast": "Available capital of ~${capacity} could fund {n} similar acquisitions",
   "recommendation": "Evaluate refinance to deploy capital into new acquisition",
   "severity": "INFO"
 }'),

(:'company_id', 'Value-Destroying Property Detection',
 '{"event": "PeriodClosed", "condition": "cash_flow < 0 for 3 consecutive periods AND roi < portfolio_avg_roi"}',
 '["financial_metric_snapshots(scope=PROPERTY)", "property_valuations"]',
 '{
   "category": "FINANCIAL",
   "finding": "{property} has had negative cash flow for 3 consecutive months and underperforms portfolio ROI",
   "cause": "NOI of ${noi} insufficient to cover debt service of ${debt_service}; appreciation of {appr}% below portfolio average of {avg_appr}%",
   "forecast": "Continuing at this trend, {property} will reduce portfolio-wide ROI by {impact}%",
   "recommendation": "Run sale scenario analysis — compare realized gain/loss vs. continued holding",
   "severity": "CRITICAL"
 }'),

(:'company_id', 'Renewal Risk Early Warning',
 '{"event": "RenewalWindowOpened", "condition": "stage=30D AND resident_response=NO_RESPONSE AND warnings(resident, level>=2) exist"}',
 '["warnings(resident_id)", "tickets(resident_id)"]',
 '{
   "category": "OPERATIONAL",
   "finding": "{resident}\\u0027s renewal at 30-day mark with no response and {n} prior level-2+ warnings",
   "cause": "History of {warning_summary}",
   "forecast": "Elevated non-renewal probability based on similar past cases",
   "recommendation": "Proactively prepare vacancy/CRM pipeline for {room} in parallel with renewal follow-up",
   "severity": "WARNING"
 }');
