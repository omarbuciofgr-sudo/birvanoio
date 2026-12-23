// One row per alert kind per UTC day (unique kind + alert_date); shown to admins on Provider Usage.
// Only fixed messages and numbers are stored, never provider bodies.
export async function recordAdminAlert(admin: any, kind: string, message: string, details: Record<string, unknown> = {}): Promise<void> {
  try {
    const { error } = await admin.from('admin_alerts').upsert({ kind, alert_date: new Date().toISOString().slice(0, 10), message, details }, { onConflict: 'kind,alert_date', ignoreDuplicates: true });
    if (error) console.warn('[admin-alert] not recorded');
  } catch { console.warn('[admin-alert] not recorded'); }
}
