import { supabase } from "@/integrations/supabase/client";
import { signupSourceProps, trackFunnelEvent } from "@/lib/funnelEvents";

const INTENT_KEY = "brivano_plan_checkout_started";
const INTENT_MAX_AGE_MS = 6 * 60 * 60 * 1000;

async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Before a search runs: true when the server holds no earlier search for this user. */
export async function hasNoEarlierCitySearch(userId: string): Promise<boolean> {
  const [results, grant] = await Promise.all([
    supabase.from("owner_search_results").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("free_search_grants").select("user_id").eq("user_id", userId).maybeSingle(),
  ]);
  if (results.error || grant.error) return false;
  return (results.count ?? 0) === 0 && !grant.data;
}

export function reportFirstCitySearch(userId: string) {
  trackFunnelEvent("first_city_search", userId);
}

/** After a lookup that returned a contact: fires only when it is the user's only successful lookup on record. */
export async function reportOwnerContactFound() {
  try {
    const userId = await currentUserId();
    if (!userId) return;
    const { count, error } = await supabase.from("owner_contact_lookups")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId).or("phone_found.eq.true,email_found.eq.true");
    if (error || count !== 1) return;
    trackFunnelEvent("first_owner_lookup", userId);
  } catch { /* analytics must never break a lookup */ }
}

/** Marks that a plan checkout was opened, so add-on checkouts returning to the same page are not counted. */
export function markPlanCheckoutStarted() {
  try { localStorage.setItem(INTENT_KEY, String(Date.now())); } catch { /* storage unavailable */ }
}

export function planCheckoutPending() {
  try {
    const at = Number(localStorage.getItem(INTENT_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < INTENT_MAX_AGE_MS;
  } catch { return false; }
}

export interface PlanPrice { name: string; monthlyPrice: number; yearlyPrice: number; monthlyPriceId: string | null; yearlyPriceId: string | null }

/** After the server confirms a paid subscription on the checkout return page. */
export async function reportPurchase(args: { workspaceId: string; tier: string; seats: number; plans: readonly PlanPrice[] }) {
  try {
    const userId = await currentUserId();
    if (!userId) return;
    const [{ data: workspace }, { data: profile }] = await Promise.all([
      supabase.from("workspaces").select("stripe_price_id").eq("id", args.workspaceId).maybeSingle(),
      supabase.from("profiles").select("signup_source").eq("user_id", userId).maybeSingle(),
    ]);
    const priceId = workspace?.stripe_price_id;
    const yearly = args.plans.find((p) => priceId && p.yearlyPriceId === priceId);
    const plan = yearly ?? args.plans.find((p) => priceId && p.monthlyPriceId === priceId)
      ?? args.plans.find((p) => p.name.toLowerCase() === args.tier);
    if (!plan) return;
    const seats = Math.max(1, args.seats || 1);
    const sent = trackFunnelEvent("purchase_completed", userId, {
      plan: plan.name,
      value: (yearly ? plan.yearlyPrice : plan.monthlyPrice) * seats,
      currency: "USD",
      billing: yearly ? "yearly" : "monthly",
      seats,
      ...signupSourceProps(profile?.signup_source),
    });
    if (sent) try { localStorage.removeItem(INTENT_KEY); } catch { /* storage unavailable */ }
  } catch { /* analytics must never break checkout */ }
}
