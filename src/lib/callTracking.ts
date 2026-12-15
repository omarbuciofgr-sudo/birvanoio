export type TrackedCall = { lead_id: string; created_at: string; call_date?: string | null; outcome?: string | null };

export function dateInTimeZone(timestamp: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(timestamp));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const trackedCallDate = (call: TrackedCall, timeZone: string) => call.call_date || dateInTimeZone(call.created_at, timeZone);

export function dailyCallSummary(calls: TrackedCall[], day: string, timeZone: string) {
  const daily = calls.filter((call) => trackedCallDate(call, timeZone) === day);
  return {
    calls: daily.length,
    leads: new Set(daily.map((call) => call.lead_id)).size,
    conversations: daily.filter((call) => call.outcome === "conversation").length,
    appointments: daily.filter((call) => call.outcome === "appointment_set").length,
  };
}

export function validateTrackedCall(callDate: string, today: string, followUpDate: string, doNotContact: boolean): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(callDate) || !Number.isFinite(Date.parse(`${callDate}T12:00:00Z`))) return "Choose a valid call date.";
  if (callDate > today) return "Call date cannot be in the future.";
  if (!doNotContact && followUpDate && followUpDate < callDate) return "Follow-up cannot be before the call.";
  return null;
}

// ---- Dialing a lead's phone from Call Tracking ----
export type DialOption = { number: string; primary: boolean; verifiedOwner: boolean; lowConfidence: boolean; type?: string };
export type ActiveCall = { leadId: string; phone: string; startedAt: string; endedAt?: string };
export const ACTIVE_CALL_KEY = "brivano_active_call";

const phoneDigits = (value: unknown) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
};

export function prettyPhone(value: string) {
  const d = phoneDigits(value);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : value;
}

/** Numbers a user may dial for a lead: main phone first, then verified, then the rest. Known-bad and litigator numbers are never offered. */
export function leadDialOptions(lead: { phone?: string | null; all_phones?: unknown }): DialOption[] {
  const main = phoneDigits(lead.phone);
  const details = new Map<string, Record<string, unknown>>();
  const order: string[] = [];
  const add = (digits: string) => { if (digits.length >= 7 && !order.includes(digits)) order.push(digits); };
  add(main);
  for (const entry of Array.isArray(lead.all_phones) ? lead.all_phones : []) {
    const detail = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : null;
    const digits = phoneDigits(detail ? detail.number : entry);
    if (detail) details.set(digits, detail);
    add(digits);
  }
  const options = order.filter((digits) => { const d = details.get(digits); return !(d?.hiddenBad || d?.tcpa); }).map((digits) => {
    const d = details.get(digits);
    return { number: digits, primary: digits === main, verifiedOwner: d?.verifiedOwner === true, lowConfidence: d?.lowConfidence === true, type: typeof d?.type === "string" ? d.type : undefined };
  });
  const rank = (o: DialOption) => (o.primary ? 0 : o.lowConfidence ? 3 : o.verifiedOwner ? 1 : 2);
  return options.sort((a, b) => rank(a) - rank(b));
}

/** Whole seconds between dialing and hanging up; null when the times are unusable. */
export function callSeconds(startedAt: string, endedAt: string): number | null {
  const seconds = Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 1000);
  return Number.isFinite(seconds) && seconds >= 0 && seconds <= 86400 ? seconds : null;
}

export function formatCallLength(seconds: number | null | undefined) {
  if (seconds == null || seconds < 0) return "";
  const m = Math.floor(seconds / 60);
  return `${m}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Reads a call in progress saved before the dialer took over the screen; anything older than a day is dropped. */
export function parseActiveCall(raw: string | null, now = Date.now()): ActiveCall | null {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value.leadId !== "string" || typeof value.phone !== "string" || !Number.isFinite(Date.parse(value.startedAt))) return null;
    if (now - Date.parse(value.startedAt) > 86400000 || Date.parse(value.startedAt) > now + 60000) return null;
    return { leadId: value.leadId, phone: value.phone, startedAt: value.startedAt, endedAt: typeof value.endedAt === "string" ? value.endedAt : undefined };
  } catch { return null; }
}
