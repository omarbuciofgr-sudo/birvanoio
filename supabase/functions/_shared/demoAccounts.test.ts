import { describe, expect, test } from "bun:test";
import { demoCreditResult, isDemoAccount } from "./demoAccounts";

describe("existing server-configured demo entitlement", () => {
  test("configured demo accounts can act without a workspace or a charge", () => {
    expect(demoCreditResult("info@brivano.io", "info@brivano.io")).toEqual({ success: true, spent: 0, remaining: 99999 });
  });
  test("ordinary users must still follow the credit charging path", () => {
    expect(demoCreditResult("member@example.com", "info@brivano.io")).toBeNull();
  });
  test("normalization matches the subscription entitlement exactly", () => {
    expect(isDemoAccount(" INFO@BRIVANO.IO ", " , info@brivano.io,other@example.com ")).toBe(true);
    expect(isDemoAccount("info@brivano.io.attacker.com", "info@brivano.io")).toBe(false);
  });
  test("missing email or missing server configuration grants no entitlement", () => {
    expect(demoCreditResult(undefined, "info@brivano.io")).toBeNull();
    expect(demoCreditResult("", ",")).toBeNull();
    expect(demoCreditResult("info@brivano.io", "")).toBeNull();
  });
});