/**
 * Property timezone helpers — SINGLE SOURCE OF TRUTH for visit/slot times.
 *
 * The property (Smyrna, TN) runs on US Central Time. Every visit time — in the
 * admin UI, the prospect emails and the /apply page — MUST render in this zone,
 * never in the viewer's browser zone. Otherwise an admin in a different timezone
 * (e.g. Mexico, UTC-6 vs Central UTC-5 in summer) sees a time shifted by an hour
 * versus what the prospect sees in the email.
 *
 * Rule: store UTC (TIMESTAMPTZ), display in PROPERTY_TZ, and label it "(CT)".
 */
export const PROPERTY_TZ = 'America/Chicago';
export const PROPERTY_TZ_LABEL = 'hora Central (CT)';

/** Wall-clock parts of an instant, evaluated in the property timezone. */
export function tzParts(date: Date): Record<string, string> {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PROPERTY_TZ, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date).reduce((a, x) => { a[x.type] = x.value; return a; }, {} as Record<string, string>);
}

/** Wall-clock time in the property TZ ('YYYY-MM-DD','HH:MM') → UTC ISO string. */
export function wallClockToISO(dateStr: string, timeStr: string): string {
  const guess = new Date(`${dateStr}T${timeStr}:00Z`);
  const p = tzParts(guess);
  const asProp = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  const offset = asProp - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString();
}

/** datetime-local input value ('YYYY-MM-DDTHH:MM') interpreted as property TZ → UTC ISO. */
export function datetimeLocalToISO(local: string): string {
  if (!local) return local;
  const [d, t] = local.split('T');
  return wallClockToISO(d, (t || '00:00').slice(0, 5));
}

/** UTC ISO → datetime-local value ('YYYY-MM-DDTHH:MM') in property TZ (for input prefill). */
export function isoToDatetimeLocal(iso: string): string {
  if (!iso) return '';
  const p = tzParts(new Date(iso));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** 'HH:MM' (24h) of a slot in the property TZ. */
export function slotHHMM(iso: string): string {
  const p = tzParts(new Date(iso));
  return `${p.hour}:${p.minute}`;
}

/** Full labeled date+time of a slot in the property TZ, e.g. "Lunes 13 jul · 9:00 AM · hora Central (CT)". */
export function formatVisitDateTime(iso: string): string {
  const d = new Date(iso);
  const day  = new Intl.DateTimeFormat('es-MX', { timeZone: PROPERTY_TZ, weekday: 'long', day: 'numeric', month: 'short' }).format(d);
  const time = new Intl.DateTimeFormat('es-MX', { timeZone: PROPERTY_TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
  return `${day.charAt(0).toUpperCase() + day.slice(1)} · ${time} · ${PROPERTY_TZ_LABEL}`;
}
