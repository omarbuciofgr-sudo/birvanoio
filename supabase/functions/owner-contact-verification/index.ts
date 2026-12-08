import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { verifyTopOwnerPhones } from '../_shared/trestle.ts';
import { rankOwnerPhones } from '../_shared/ownerAccuracy.ts';
const corsHeaders = { 'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version' };
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
const Schema=z.object({listingId:z.string().min(1).max(300).optional(),leadId:z.string().uuid().optional(),scrapedLeadId:z.string().uuid().optional()}).refine(b=>[b.listingId,b.leadId,b.scrapedLeadId].filter(Boolean).length===1);
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 try {
  const auth=req.headers.get('Authorization'); if(!auth?.startsWith('Bearer '))return json({error:'Unauthorized'},401);
  const url=Deno.env.get('SUPABASE_URL')!;
  const caller=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}}});
  const {data:{user},error}=await caller.auth.getUser(); if(error||!user)return json({error:'Unauthorized'},401);
  const parsed=Schema.safeParse(await req.json()); if(!parsed.success)return json({error:'One saved listing or lead is required'},400);
  const b=parsed.data; const table=b.leadId?'leads':b.scrapedLeadId?'scraped_leads':'owner_search_results';
  let query=caller.from(table).select('*');
  query=b.listingId?query.eq('user_id',user.id).eq('external_id',b.listingId):query.eq('id',b.leadId||b.scrapedLeadId);
  const {data:stored}=await query.maybeSingle(); if(!stored)return json({error:'Lead not found'},404);
  const row=b.listingId?stored.listing_data:stored;
  if(!['matched','partial','entity'].includes(row.owner_match_status)||/no.longer|off.market|rented|sold/i.test(row.listing_status??''))return json({success:true,listing:row});
  const name=row.entity_contact_name||row.owner_name||row.contact_name||row.full_name;
  if(!name||row.owner_match_status==='entity'&&!row.entity_contact_name)return json({success:true,listing:row});
  const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const phones=rankOwnerPhones((row.all_phones??[]).map((p:any)=>typeof p==='string'?{number:p,type:'unknown'}:p));
  const nextPhones=rankOwnerPhones(await verifyTopOwnerPhones(admin,phones,name,{street:row.address_line1||row.address||row.business_name||'',city:row.city,state:row.state,zip:row.zip_code},row.owner_email||row.email||row.best_email,b.listingId||b.leadId||b.scrapedLeadId));
  const oldChecks=row.confidence_breakdown||row.owner_confidence_breakdown||[];
  const checks=oldChecks.filter((c:any)=>!['Verified owner phone (Trestle)','Best phone registered to someone else'].includes(c.label));
  const verified=nextPhones.some(p=>p.verifiedOwner&&!p.hiddenBad&&!p.tcpa&&!p.globalDemoted);
  const mismatch=phones[0]&&nextPhones.find(p=>p.number===phones[0].number)?.trestle?.nameMatch===false;
  checks.push({label:'Verified owner phone (Trestle)',points:verified?15:0,passed:verified},{label:'Best phone registered to someone else',points:mismatch?-15:0,passed:!!mismatch});
  // Preserve the prior evidence score when old leads have no breakdown.
  if(!oldChecks.length) checks.unshift({label:'Previously recorded owner evidence',points:row.skip_trace_confidence??row.lead_score??row.confidence_score??0,passed:true});
  const score=Math.max(0,Math.min(100,checks.reduce((n:number,c:any)=>n+Number(c.points||0),0)));
  const best=nextPhones.find(p=>!p.hiddenBad&&!p.lowConfidence&&!p.globalDemoted&&!p.tcpa);
  const patch:any={all_phones:nextPhones};
  if(b.listingId)Object.assign(patch,{owner_phone:best?.number??null,skip_trace_confidence:score,confidence_score:score,confidence_breakdown:checks});
  else if(b.leadId)Object.assign(patch,{phone:best?.number??null,lead_score:score,owner_confidence_breakdown:checks});
  else Object.assign(patch,{best_phone:best?.number??null,confidence_score:score,owner_confidence_breakdown:checks});
  const write=b.listingId?admin.from(table).update({listing_data:{...row,...patch}}).eq('user_id',user.id).eq('external_id',b.listingId):admin.from(table).update(patch).eq('id',b.leadId||b.scrapedLeadId);
  const {error:saveError}=await write;if(saveError)return json({success:true,listing:row});
  return json({success:true,listing:{...row,...patch}});
 }catch{console.warn('[owner verification] skipped after failure');return json({success:false,error:'Verification unavailable'},503);}
});
