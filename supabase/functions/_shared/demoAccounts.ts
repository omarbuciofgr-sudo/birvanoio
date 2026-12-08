// Keep the existing server-configured demo entitlement consistent across consumers.
export function isDemoAccount(email: string | undefined, configuredEmails: string): boolean {
  if (!email?.trim()) return false;
  return configuredEmails.split(",").some((entry) => entry.trim().toLowerCase() === email.trim().toLowerCase());
}

export function demoCreditResult(email: string | undefined, configuredEmails: string) {
  return isDemoAccount(email, configuredEmails)
    ? { success: true, spent: 0, remaining: 99999 }
    : null;
}