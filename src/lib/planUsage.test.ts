import { describe, expect, it } from "bun:test";
import { ownerLookupsFor } from "./planUsage";
import { DEFAULT_ACTION_COSTS, DEFAULT_PLAN_RULES } from "@/hooks/usePricingSettings";

describe("ownerLookupsFor", () => {
  it("gives the Free plan 5 owner contact lookups", () => {
    expect(ownerLookupsFor(DEFAULT_PLAN_RULES.free.credits, DEFAULT_ACTION_COSTS.owner_contact)).toBe(5);
  });
  it("gives the Starter plan 100 owner contact lookups", () => {
    expect(ownerLookupsFor(1000, 10)).toBe(100);
  });
});
