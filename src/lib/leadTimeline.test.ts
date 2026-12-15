import { describe, expect, test } from "bun:test";
import { buildLeadTimeline, filterTimeline, groupTimelineByDay, sinceLabel, timelineSummary } from "./leadTimeline";

const log = (over: Record<string, unknown>) => ({ id: String(over.id), type: "call", direction: "outbound", subject: null, content: null, created_at: "2026-12-10T18:00:00Z", ...over }) as any;
const logs = [
  log({ id: "c1", outcome: "voicemail", call_date: "2026-12-10", dialed_phone: "7027882460", duration_seconds: 72, next_step: "Try again Friday" }),
  log({ id: "c2", outcome: "conversation", call_date: "2026-12-12", created_at: "2026-12-12T18:00:00Z", content: "Open to selling in spring" }),
  log({ id: "e1", type: "email", subject: "Your home on Elm St", content: "Hi", created_at: "2026-12-11T18:00:00Z" }),
  log({ id: "s1", type: "sms", direction: "inbound", content: "Call me tomorrow", created_at: "2026-12-13T18:00:00Z" }),
  log({ id: "n1", type: "note", direction: null, content: "Prefers texts", created_at: "2026-12-14T18:00:00Z" }),
];
const followUps = [
  { id: "f1", due_date: "2026-12-09", note: "Send comps", done_at: "2026-12-11T19:00:00Z", created_at: "2026-12-08T10:00:00Z" },
  { id: "f2", due_date: "2026-12-20", note: null, done_at: null, created_at: "2026-12-12T10:00:00Z" },
  { id: "f3", due_date: "2026-12-13", note: "Overdue one", done_at: null, created_at: "2026-12-12T10:00:00Z" },
];
const built = buildLeadTimeline({ logs, followUps, leadCreatedAt: "2026-12-01T18:00:00Z", today: "2026-12-15" });

describe("Lead follow-up timeline", () => {
  test("calls, messages, notes and completed follow-ups appear newest first", () => {
    expect(built.items.map((i) => i.id)).toEqual(["n1", "s1", "c2", "f1", "e1", "c1", "lead-created"]);
  });
  test("a call shows its outcome, number dialed, length and next step", () => {
    const call = built.items.find((i) => i.id === "c1")!;
    expect(call.title).toBe("Call · Voicemail");
    expect(call.meta).toEqual(["(702) 788-2460", "1:12", "Next: Try again Friday"]);
    expect(call.answered).toBe(false);
  });
  test("open follow-ups are listed soonest first and flagged when overdue", () => {
    expect(built.upcoming.map((f) => [f.id, f.overdue])).toEqual([["f3", true], ["f2", false]]);
  });
  test("summary counts answered calls and ignores notes and replies for last contact", () => {
    const s = timelineSummary(built.items, built.upcoming, "2026-12-15");
    expect(s).toMatchObject({ calls: 2, answered: 1, messages: 2, notes: 1, replies: 1, lastContact: "2026-12-12", daysSinceContact: 3 });
    expect(s.nextFollowUp?.id).toBe("f3");
  });
  test("a lead with only a note has not been contacted", () => {
    const only = buildLeadTimeline({ logs: [logs[4]], followUps: [], today: "2026-12-15" });
    expect(timelineSummary(only.items, only.upcoming, "2026-12-15").lastContact).toBeNull();
    expect(sinceLabel(null)).toBe("Not contacted yet");
  });
  test("filters keep one kind and days group consecutive items", () => {
    expect(filterTimeline(built.items, "message").map((i) => i.id)).toEqual(["s1", "e1"]);
    const groups = groupTimelineByDay(built.items);
    expect(groups.find((g) => g.day === "2026-12-11")?.items.map((i) => i.id)).toEqual(["f1", "e1"]);
  });
});
