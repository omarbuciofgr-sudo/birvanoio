import { analytics } from "@heycatch/sdk";

/** The four funnel steps measured from signup to paid. */
export const FUNNEL_EVENTS = ["signup_completed", "first_city_search", "first_owner_lookup", "purchase_completed"] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];
export type FunnelProps = Record<string, string | number | boolean>;

// Only these keys ever leave the browser; anything else (email, phone, address, owner data) is dropped.
const ALLOWED_KEYS = ["utm_source", "utm_medium", "utm_campaign", "plan", "value", "currency", "billing", "seats"] as const;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(?:\d[\s().+-]*){7,}/;

export function sanitizeFunnelProps(input?: Record<string, unknown> | null): FunnelProps {
  const out: FunnelProps = {};
  for (const key of ALLOWED_KEYS) {
    const value = input?.[key];
    if (typeof value === "number" ? Number.isFinite(value) : typeof value === "boolean") out[key] = value as number | boolean;
    else if (typeof value === "string") {
      const text = value.trim().slice(0, 100);
      if (text && !EMAIL.test(text) && !PHONE.test(text)) out[key] = text;
    }
  }
  return out;
}

/** utm_source / utm_medium / utm_campaign from profiles.signup_source, when present. */
export function signupSourceProps(source: unknown): FunnelProps {
  if (!source || typeof source !== "object") return {};
  const { utm_source, utm_medium, utm_campaign } = source as Record<string, unknown>;
  return sanitizeFunnelProps({ utm_source, utm_medium, utm_campaign });
}

export interface FunnelDeps {
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  send: (name: FunnelEvent, props: FunnelProps) => void;
  target: { dataLayer?: unknown[] } | null;
}

const sentThisLoad = new Set<string>();
const browserDeps = (): FunnelDeps => {
  let storage: FunnelDeps["storage"] = null;
  try { storage = typeof localStorage === "undefined" ? null : localStorage; } catch { /* storage blocked */ }
  return {
    storage,
    send: (name, props) => analytics.trackEvent(name, props),
    target: typeof window === "undefined" ? null : (window as unknown as { dataLayer?: unknown[] }),
  };
};

/**
 * Sends one funnel event at most once per user and browser. Callers confirm from server data that the
 * action succeeded and was the user's first; the stored flag is only a second guard against repeats.
 * The user id is used for the once-only flag and never appears in the payload.
 */
export function trackFunnelEvent(name: FunnelEvent, userId: string, props?: Record<string, unknown> | null, deps: FunnelDeps = browserDeps()): boolean {
  if (!userId || !FUNNEL_EVENTS.includes(name)) return false;
  const key = `brivano_funnel:${name}:${userId}`;
  if (sentThisLoad.has(key)) return false;
  try { if (deps.storage?.getItem(key)) return false; } catch { /* fall back to the in-memory guard */ }
  sentThisLoad.add(key);
  try { deps.storage?.setItem(key, new Date().toISOString()); } catch { /* storage unavailable */ }
  const payload = sanitizeFunnelProps(props);
  try { deps.send(name, payload); } catch { /* analytics must never break the app */ }
  if (deps.target) {
    deps.target.dataLayer = deps.target.dataLayer || [];
    deps.target.dataLayer.push({ event: name, ...payload });
  }
  return true;
}

/** Test hook: forgets the in-memory guard. */
export function resetFunnelMemory() { sentThisLoad.clear(); }
