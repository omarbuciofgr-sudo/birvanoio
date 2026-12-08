type AccessClient = {
  from: (table: 'phone_compliance_access') => {
    upsert: (rows: { user_id: string; phone: string }[], options: { onConflict: string; ignoreDuplicates: boolean }) => PromiseLike<{ error: unknown }>;
  };
};

// Only call after verifying the caller with Auth and normalizing requested phones.
export async function grantPhoneCheckAccess(admin: AccessClient, userId: string, phones: string[]) {
  const { error } = await admin.from('phone_compliance_access').upsert(
    phones.map(phone => ({ user_id: userId, phone })),
    { onConflict: 'user_id,phone', ignoreDuplicates: true },
  );
  return !error;
}