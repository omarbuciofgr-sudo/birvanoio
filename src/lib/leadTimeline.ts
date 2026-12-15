// One lead's history as a single timeline: calls, messages, notes and follow-ups, newest first.
import { OUTCOMES } from "@/lib/playbook";
import { formatCallLength, prettyPhone } from "@/lib/callTracking";

export type TimelineLog = {
  id: string; type: string; direction: string | null; subject: string | null; content: string | null; created_at: string;
  outcome?: string | null; call_date?: string | null; next_step?: string | null; follow_up_date?: string | null;
  dialed_phone?: string | null; duration_seconds?: number | null;
};
export type TimelineFollowUp = { id: string; due_date: string; note: string | null; done_at: string | null; created_at: string };
export type TimelineKind = "call" | "message" | "note" | "followup" | "milestone";
export type TimelineFilter = "all" | Exclude<TimelineKind, "milestone">;
export type TimelineItem = {
  id: string; kind: TimelineKind; channel?: "email" | "sms"; inbound?: boolean;
  /** Calendar day the item belongs to (YYYY-MM-DD) and the moment used to order items within a day. */
  day: string; at: string;
  title: string; detail?: string; meta: string[]; answered?: boolean;
};
export type OpenFollowUp = { id: string; due_date: string; note: string | null; overdue: boolean };

const ANSWERED = new Set(["conversation", "not_interested", "appointment_set", "do_not_call"]);
const localDay = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const clean = (text: string | null | undefined) => text?.trim() || undefined;

export function buildLeadTimeline(input: { logs: TimelineLog[]; followUps: TimelineFollowUp[]; leadCreatedAt?: string | null; today: string }) {
  const items: TimelineItem[] = [];
  for (const log of input.logs) {
    const inbound = log.direction === "inbound";
    if (log.type === "call") {
      const outcome = OUTCOMES.find((o) => o.key === log.outcome)?.label;
      const meta = [
        log.dialed_phone ? prettyPhone(log.dialed_phone) : "",
        log.duration_seconds ? formatCallLength(log.duration_seconds) : "",
        log.next_step ? `Next: ${log.next_step}` : "",
      ].filter(Boolean);
      items.push({
        id: log.id, kind: "call", inbound, day: log.call_date || localDay(log.created_at), at: log.created_at,
        title: outcome ? `${inbound ? "Incoming call" : "Call"} · ${outcome}` : inbound ? "Incoming call" : "Call",
        detail: clean(log.content), meta, answered: log.outcome ? ANSWERED.has(log.outcome) : undefined,
      });
    } else if (log.type === "email" || log.type === "sms") {
      const name = log.type === "email" ? "Email" : "Text";
      items.push({
        id: log.id, kind: "message", channel: log.type, inbound, day: localDay(log.created_at), at: log.created_at,
        title: `${name} ${inbound ? "received" : "sent"}${clean(log.subject) ? ` · ${clean(log.subject)}` : ""}`,
        detail: clean(log.content), meta: [],
      });
    } else {
      items.push({ id: log.id, kind: "note", day: localDay(log.created_at), at: log.created_at, title: clean(log.subject) || "Note", detail: clean(log.content), meta: [] });
    }
  }
  const upcoming: OpenFollowUp[] = [];
  for (const f of input.followUps) {
    if (f.done_at) items.push({ id: f.id, kind: "followup", day: localDay(f.done_at), at: f.done_at, title: "Follow-up completed", detail: clean(f.note), meta: [`Was due ${new Date(`${f.due_date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`] });
    else upcoming.push({ id: f.id, due_date: f.due_date, note: f.note, overdue: f.due_date < input.today });
  }
  if (input.leadCreatedAt) items.push({ id: "lead-created", kind: "milestone", day: localDay(input.leadCreatedAt), at: input.leadCreatedAt, title: "Added to your leads", meta: [] });
  items.sort((a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at));
  upcoming.sort((a, b) => a.due_date.localeCompare(b.due_date));
  return { items, upcoming };
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);

/** Headline numbers for a lead. Last contact counts calls and messages you made, never notes. */
export function timelineSummary(items: TimelineItem[], upcoming: OpenFollowUp[], today: string) {
  const calls = items.filter((i) => i.kind === "call");
  const outreach = items.filter((i) => (i.kind === "call" || i.kind === "message") && !i.inbound);
  const lastContact = outreach.length ? outreach.reduce((latest, i) => (i.day > latest ? i.day : latest), outreach[0].day) : null;
  return {
    calls: calls.length,
    answered: calls.filter((i) => i.answered).length,
    messages: items.filter((i) => i.kind === "message").length,
    notes: items.filter((i) => i.kind === "note").length,
    replies: items.filter((i) => i.kind === "message" && i.inbound).length,
    lastContact,
    daysSinceContact: lastContact ? Math.max(0, daysBetween(lastContact, today)) : null,
    nextFollowUp: upcoming[0] ?? null,
  };
}

export const filterTimeline = (items: TimelineItem[], filter: TimelineFilter) => (filter === "all" ? items : items.filter((i) => i.kind === filter));

/** Consecutive items sharing a day, in the order given. */
export function groupTimelineByDay(items: TimelineItem[]) {
  const groups: { day: string; items: TimelineItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.day === item.day) last.items.push(item);
    else groups.push({ day: item.day, items: [item] });
  }
  return groups;
}

export function sinceLabel(days: number | null) {
  if (days === null) return "Not contacted yet";
  if (days === 0) return "Today";
  return days === 1 ? "Yesterday" : `${days} days ago`;
}
