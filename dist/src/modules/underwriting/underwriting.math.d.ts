/**
 * Standard amortizing-loan math used by the underwriting engine.
 * All rates are annual (e.g. 0.065 = 6.5%) and terms are in months.
 */
export declare function monthlyPayment(principal: number, annualRate: number, termMonths: number): number;
export declare function principalFromPayment(payment: number, annualRate: number, termMonths: number): number;
/** Monthly payment per $1 of principal — used to translate a cap rate into an implied max LTV under a DSCR constraint. */
export declare function paymentFactor(annualRate: number, termMonths: number): number;
