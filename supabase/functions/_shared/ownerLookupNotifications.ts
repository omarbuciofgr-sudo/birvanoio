// Owner-only, daily-capped alerts. Provider bodies, owner contacts and property addresses never enter these messages.
export interface OwnerLookupAlertDetails {
  reason: string;
  batchData: string;
  tracerfy: string;
}

export type OwnerLookupAlertKind = 'owner_lookup_fallback' | 'owner_lookup_failed';

type NotificationResult = { sent: boolean; reason?: string; message?: string };
type NotificationSender = (
  message: { subject: string; text: string },
  options: { apiKey?: string; idempotencyKey: string },
) => Promise<NotificationResult>;

const sendOwnerNotification: NotificationSender = async (message, options) => {
  const { notifyOwner } = await import('npm:@lovable.dev/email-js@0.12.0');
  return await notifyOwner(message, options);
};

const cleanError = (value: unknown, fallback: string) => {
  const text = typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return (text || fallback).slice(0, 240);
};

export function batchDataNotificationDetails(provider: { httpStatus: number; error?: string; rawSummary?: string }): string {
  const balance = provider.httpStatus === 402 || provider.httpStatus === 403
    ? provider.rawSummary?.match(/Insufficient balance[\s\S]*?available balance is ([\d.]+)/i)
    : null;
  if (balance || (provider.rawSummary && [402, 403].includes(provider.httpStatus) && /insufficient balance|out of credits|quota/i.test(provider.rawSummary))) {
    const cost = provider.rawSummary?.match(/cost up to ([\d.]+)/i)?.[1];
    return `HTTP ${provider.httpStatus}: Insufficient balance or quota. Available balance: ${balance?.[1] ?? 'not supplied'}; request cost up to: ${cost ?? 'not supplied'}.`;
  }
  if (provider.httpStatus === 0) {
    if (/TimeoutError|AbortError|timed out/i.test(`${provider.error ?? ''} ${provider.rawSummary ?? ''}`)) return 'Request timed out before BatchData answered.';
    return `Network error: ${cleanError(provider.error, 'BatchData did not answer.')}`;
  }
  return `HTTP ${provider.httpStatus}: ${cleanError(provider.error, 'BatchData request failed.')}`;
}

export function tracerfyNotificationDetails(lookup: { answered: boolean; advanced: boolean; persons: unknown[]; httpStatus?: number; error?: string }): string {
  if (lookup.answered) {
    return `HTTP ${lookup.httpStatus || 200}: ${lookup.advanced ? 'Advanced' : 'Standard'} lookup answered with ${lookup.persons.length ? 'a possible owner contact' : 'no owner contact'}.`;
  }
  const http = lookup.error?.match(/^http_(\d{3})$/)?.[1];
  if (http) return `HTTP ${http}: Tracerfy request failed.`;
  const reasons: Record<string, string> = {
    missing_api_key: 'Tracerfy API key is not configured.',
    incomplete_address: 'Tracerfy was not called because the address was incomplete.',
    daily_cap: 'The Tracerfy daily cap was reached.',
    timeout: 'Tracerfy timed out before answering.',
    invalid_response: 'Tracerfy returned an invalid response.',
    reservation_unavailable: 'The provider reservation service was unavailable.',
    cache_unavailable: 'The provider cache was unavailable.',
    network: 'A network error prevented Tracerfy from answering.',
  };
  return cleanError(reasons[lookup.error ?? ''] ?? (lookup.error ? `Tracerfy did not answer: ${lookup.error}.` : ''), 'Tracerfy did not answer.');
}

export async function notifyOwnerLookupAlert(
  admin: any,
  kind: OwnerLookupAlertKind,
  details: OwnerLookupAlertDetails,
  sender: NotificationSender = sendOwnerNotification,
): Promise<NotificationResult | null> {
  try {
    const { data: alert, error } = await admin.rpc('record_owner_lookup_email_alert', {
      p_kind: kind,
      p_message: kind === 'owner_lookup_failed' ? 'Owner contact lookups failed.' : 'Owner contact lookups used the Tracerfy fallback.',
      p_details: details,
    });
    if (error || !alert?.should_email) return null;
    const date = String(alert.alert_date);
    const subject = kind === 'owner_lookup_failed' ? 'Brivano owner lookup failure alert' : 'Brivano Tracerfy fallback alert';
    const text = [
      kind === 'owner_lookup_failed' ? 'Both providers failed to answer an owner contact lookup.' : 'An owner contact lookup used the Tracerfy fallback.',
      '',
      `Alert date (UTC): ${date}`,
      `Events so far today: ${Number(alert.count) || 1}`,
      `Reason: ${details.reason}`,
      `BatchData: ${details.batchData}`,
      `Tracerfy: ${details.tracerfy}`,
      '',
      'Only the first alert of this type each UTC day sends an email. Later events update the daily count without sending more email.',
    ].join('\n');
    const result = await sender({ subject, text }, {
      apiKey: Deno.env.get('LOVABLE_API_KEY'),
      idempotencyKey: `owner-lookup-${kind}-${date}`,
    });
    console.log('owner notification', JSON.stringify(result));
    if (result.sent) await admin.rpc('mark_owner_lookup_email_alert_sent', { p_kind: kind });
    return result;
  } catch {
    // Alert delivery must never change the lookup result or charging outcome.
    return null;
  }
}
