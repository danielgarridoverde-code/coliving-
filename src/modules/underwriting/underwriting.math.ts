/**
 * Standard amortizing-loan math used by the underwriting engine.
 * All rates are annual (e.g. 0.065 = 6.5%) and terms are in months.
 */

export function monthlyPayment(principal: number, annualRate: number, termMonths: number): number {
  if (principal <= 0) return 0;
  const r = annualRate / 12;
  if (r === 0) return principal / termMonths;
  const factor = Math.pow(1 + r, termMonths);
  return (principal * r * factor) / (factor - 1);
}

export function principalFromPayment(payment: number, annualRate: number, termMonths: number): number {
  if (payment <= 0) return 0;
  const r = annualRate / 12;
  if (r === 0) return payment * termMonths;
  const factor = Math.pow(1 + r, termMonths);
  return (payment * (factor - 1)) / (r * factor);
}

/** Monthly payment per $1 of principal — used to translate a cap rate into an implied max LTV under a DSCR constraint. */
export function paymentFactor(annualRate: number, termMonths: number): number {
  return monthlyPayment(1, annualRate, termMonths);
}
