import type { BatchDataAddress, BatchDataPhone } from './batchData.ts';
import { cachedProviderCall, normalizedProviderKey } from './providerUsage.ts';
export const TRESTLE_ENDPOINT = 'https://api.trestleiq.com/2.0/real_contact';
export type TrestleCheck = { nameMatch?: boolean; grade?: string; activityScore?: number; lineType?: string; isValid?: boolean; checkedAt: string };
export function applyTrestle(phone: BatchDataPhone, check: TrestleCheck): BatchDataPhone {
  const hidden = check.isValid === false || ['D','F'].includes(check.grade ?? '');
  const verified = !hidden && check.nameMatch === true && ['A','B'].includes(check.grade ?? '');
  return { ...phone, trestle: check, verifiedOwner: verified, hiddenBad: hidden, lowConfidence: phone.lowConfidence || check.nameMatch === false, verificationNote: check.nameMatch === false ? 'Phone registered to someone else' : undefined };
}
export async function verifyTopOwnerPhones(admin: any, phones: BatchDataPhone[], ownerName: string | null, address: BatchDataAddress, email?: string, leadId?: string): Promise<BatchDataPhone[]> {
  const key = Deno.env.get('TRESTLE_API_KEY') || Deno.env.get('TRESTLE_REAL_CONTACT_API_KEY');
  if (!key || !ownerName) { console.info('[trestle] key or matched owner missing; skipped'); return phones; }
  const output = [...phones];
  // Caller supplies ranked, identity-matched phones; never raw scraped contacts.
  for (const { p, index } of phones.map((p,index)=>({p,index})).filter(({p})=>!p.tcpa && !p.globalDemoted).slice(0,2)) {
    const normalized = p.number.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
    if (!/^\d{10}$/.test(normalized)) continue;
    const body = await cachedProviderCall(admin,'trestle',TRESTLE_ENDPOINT,normalizedProviderKey([normalized,ownerName]),leadId,false,async()=>{
      const url = new URL(TRESTLE_ENDPOINT);
      for (const [name,value] of Object.entries({ name: ownerName, phone: normalized, email, 'address.street_line_1': address.street, 'address.city': address.city, 'address.state_code': address.state, 'address.postal_code': address.zip, 'address.country_code':'US' })) if (value) url.searchParams.set(name,value);
      const response = await fetch(url,{headers:{'x-api-key':key},signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error(`http_${response.status}`);
      const data = await response.json(); if (!data.phone || data.error) throw new Error('Invalid provider response');
      return { nameMatch: typeof data.phone.name_match==='boolean'?data.phone.name_match:undefined, grade: typeof data.phone.contact_grade==='string'?data.phone.contact_grade.toUpperCase():undefined, activityScore: data.phone.activity_score, lineType:data.phone.line_type,isValid:typeof data.phone.is_valid==='boolean'?data.phone.is_valid:undefined,checkedAt:new Date().toISOString() };
    });
    if(body) output[index]=applyTrestle(p,body);
  }
  return output;
}
