import { describe, expect, test } from "bun:test";
import { callSeconds, dailyCallSummary, formatCallLength, leadDialOptions, parseActiveCall, trackedCallDate, validateTrackedCall } from "./callTracking";

describe("Call Tracking", () => {
  test("every outcome including no answer contributes to daily calls", () => {
    const calls = ["no_answer", "voicemail", "conversation", "not_interested", "appointment_set", "do_not_call"].map((outcome, i) => ({ lead_id: String(i), outcome, created_at: "2026-10-25T02:00:00Z" }));
    expect(dailyCallSummary(calls, "2026-10-24", "America/Chicago")).toEqual({ calls: 6, leads: 6, conversations: 1, appointments: 1 });
  });
  test("repeated calls remain separate but a daily owner counts once", () => {
    const call = { lead_id: "one", outcome: "no_answer", created_at: "2026-10-25T02:00:00Z" };
    expect(dailyCallSummary([call, call], "2026-10-24", "America/Chicago")).toMatchObject({ calls: 2, leads: 1 });
  });
  test("a historical call belongs to its selected date, not entry date", () => {
    expect(trackedCallDate({ lead_id: "one", call_date: "2026-10-20", created_at: "2026-10-25T02:00:00Z" }, "America/Chicago")).toBe("2026-10-20");
  });
  test("future calls are rejected", () => {
    expect(validateTrackedCall("2026-10-26", "2026-10-25", "", false)).toBe("Call date cannot be in the future.");
  });
  test("follow-up cannot precede the call", () => {
    expect(validateTrackedCall("2026-10-25", "2026-10-25", "2026-10-24", false)).toBe("Follow-up cannot be before the call.");
  });
  test("do not contact ignores the follow-up date", () => {
    expect(validateTrackedCall("2026-10-25", "2026-10-25", "2026-10-24", true)).toBeNull();
  });
});
describe("Dialing a lead", () => {
  const lead = { phone: "(702) 788-2460", all_phones: [
    { number: "3105550000", lowConfidence: true },
    { number: "7025551111", verifiedOwner: true, type: "Mobile" },
    { number: "17027882460", sources: ["batchdata"] },
    { number: "6716372509", hiddenBad: true },
    { number: "2125550000", tcpa: true },
    "4155552222",
  ] };
  test("offers the main phone first, then verified, and lists each number once", () => {
    expect(leadDialOptions(lead).map((o) => o.number)).toEqual(["7027882460", "7025551111", "4155552222", "3105550000"]);
    expect(leadDialOptions(lead)[0].primary).toBe(true);
  });
  test("never offers likely-bad or litigator numbers", () => {
    const numbers = leadDialOptions(lead).map((o) => o.number);
    expect(numbers).not.toContain("6716372509");
    expect(numbers).not.toContain("2125550000");
    expect(leadDialOptions({ phone: "2125550000", all_phones: [{ number: "2125550000", tcpa: true }] })).toEqual([]);
  });
  test("a lead without phones has nothing to dial", () => {
    expect(leadDialOptions({ phone: null, all_phones: null })).toEqual([]);
  });
  test("call length runs from dialing to hanging up", () => {
    expect(callSeconds("2026-12-15T21:00:00Z", "2026-12-15T21:01:12Z")).toBe(72);
    expect(formatCallLength(72)).toBe("1:12");
    expect(callSeconds("2026-12-15T21:01:00Z", "2026-12-15T21:00:00Z")).toBeNull();
  });
  test("a call in progress survives a reload but not a day", () => {
    const now = Date.parse("2026-12-15T21:05:00Z");
    const saved = JSON.stringify({ leadId: "a", phone: "7027882460", startedAt: "2026-12-15T21:00:00Z" });
    expect(parseActiveCall(saved, now)).toEqual({ leadId: "a", phone: "7027882460", startedAt: "2026-12-15T21:00:00Z", endedAt: undefined });
    expect(parseActiveCall(saved, now + 2 * 86400000)).toBeNull();
    expect(parseActiveCall("not json", now)).toBeNull();
  });
});
