import { supabase } from '@/integrations/supabase/client';
// Only saved IDs are sent; the authenticated service loads the owner's contacts itself.
export async function verifySavedOwnerRows<T>(rows: T[]): Promise<T[]> {
  const output = [...rows]; let cursor=0;
  const worker=async()=>{while(cursor<output.length){const i=cursor++;const row=output[i] as any;
    if(!['matched','partial','entity'].includes(row.owner_match_status)||!(row.owner_phone||row.phone||row.best_phone||row.all_phones?.length))continue;
    const listingId=row.rentcast_id||row.external_id;
    const body=listingId?{listingId}:row.id?('business_name' in row?{leadId:row.id}:{scrapedLeadId:row.id}):null;
    if(!body)continue;
    try{const {data,error}=await supabase.functions.invoke('owner-contact-verification',{body});if(!error&&data?.success&&data.listing)output[i]={...row,...data.listing};}catch{/* Keep existing evidence; verification is optional. */}
  }};
  await Promise.all(Array.from({length:Math.min(3,rows.length)},worker));return output;
}
