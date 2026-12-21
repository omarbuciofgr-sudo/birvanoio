import { beforeEach, expect, test } from "bun:test";
import { resetFunnelMemory, sanitizeFunnelProps, signupSourceProps, trackFunnelEvent, type FunnelDeps } from "./funnelEvents";

function fakeDeps() {
  const store = new Map<string, string>();
  const sent: Array<{ name: string; props: Record<string, unknown> }> = [];
  const target: { dataLayer?: unknown[] } = {};
  const deps: FunnelDeps = {
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v); } },
    send: (name, props) => { sent.push({ name, props }); },
    target,
  };
  return { deps, sent, target, store };
}

beforeEach(() => resetFunnelMemory());

test("each event is sent once per user to HeyCatch and the dataLayer", () => {
  const { deps, sent, target } = fakeDeps();
  expect(trackFunnelEvent("first_city_search", "user-1", {}, deps)).toBe(true);
  expect(trackFunnelEvent("first_city_search", "user-1", {}, deps)).toBe(false);
  expect(sent).toEqual([{ name: "first_city_search", props: {} }]);
  expect(target.dataLayer).toEqual([{ event: "first_city_search" }]);
  expect(trackFunnelEvent("first_owner_lookup", "user-1", {}, deps)).toBe(true);
  expect(trackFunnelEvent("first_city_search", "user-2", {}, deps)).toBe(true);
  expect(sent.length).toBe(3);
});

test("the stored flag blocks a repeat after a reload", () => {
  const { deps, sent } = fakeDeps();
  trackFunnelEvent("signup_completed", "user-1", {}, deps);
  resetFunnelMemory();
  expect(trackFunnelEvent("signup_completed", "user-1", {}, deps)).toBe(false);
  expect(sent.length).toBe(1);
});

test("still once-only when storage is unavailable, and creates a missing dataLayer", () => {
  const { deps, sent, target } = fakeDeps();
  const broken: FunnelDeps = { ...deps, storage: { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } } };
  expect(trackFunnelEvent("purchase_completed", "user-1", { plan: "Starter", value: 49 }, broken)).toBe(true);
  expect(trackFunnelEvent("purchase_completed", "user-1", { plan: "Starter", value: 49 }, broken)).toBe(false);
  expect(sent.length).toBe(1);
  expect(Array.isArray(target.dataLayer)).toBe(true);
});

test("payload carries no personal data and never the user id", () => {
  const { deps, sent, target } = fakeDeps();
  trackFunnelEvent("purchase_completed", "user-abc-123", {
    plan: "Starter", value: 49, currency: "USD", utm_source: "google", utm_medium: "cpc", utm_campaign: "launch",
    email: "owner@example.com", phone: "872-307-0387", address: "12 Oak Street", owner_name: "Maria", user_id: "user-abc-123",
    referrer: "https://example.com/?email=a@b.co", landing_path: "/pricing",
  }, deps);
  const expected = { plan: "Starter", value: 49, currency: "USD", utm_source: "google", utm_medium: "cpc", utm_campaign: "launch" };
  expect(sent[0].props).toEqual(expected);
  expect(target.dataLayer).toEqual([{ event: "purchase_completed", ...expected }]);
  expect(JSON.stringify([sent, target.dataLayer])).not.toContain("user-abc-123");
});

test("allowed keys are dropped when their value looks like an email or phone", () => {
  expect(sanitizeFunnelProps({ utm_source: "a@b.co", utm_campaign: "+1 (872) 307-0387", utm_medium: " cpc ", plan: { x: 1 }, value: NaN }))
    .toEqual({ utm_medium: "cpc" });
});

test("signup source keeps only the three utm fields that are present", () => {
  expect(signupSourceProps({ utm_source: "ig", utm_medium: "", utm_campaign: "c1", referrer: "https://x.com", landing_path: "/" }))
    .toEqual({ utm_source: "ig", utm_campaign: "c1" });
  expect(signupSourceProps(null)).toEqual({});
});

test("ignores unknown event names and a missing user", () => {
  const { deps, sent } = fakeDeps();
  expect(trackFunnelEvent("made_up" as never, "user-1", {}, deps)).toBe(false);
  expect(trackFunnelEvent("signup_completed", "", {}, deps)).toBe(false);
  expect(sent.length).toBe(0);
});
