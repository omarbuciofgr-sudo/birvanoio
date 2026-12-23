import { test, expect } from 'bun:test';
import { needsTracerfy, parseTracerfy, tracerfyRequest, mergeSameOwner } from './tracerfy.ts';
import { applyTrestle } from './trestle.ts';
import { rankOwnerPhones, selectOwnerPerson, computeOwnerConfidence } from './ownerAccuracy.ts';
import { cachedProviderCall } from './providerUsage.ts';
const person=(name='Joe Smith'):any=>({fullName:name,firstName:name.split(' ')[0],lastName:name.split(' ')[1],phones:[{number:'3125550100',type:'Mobile',score:90,reachable:true,sources:['batchdata']}],emails:[],matched:true,ownerOfRecord:true,deceased:false,tcpaLitigator:false});
test('good matched mobile avoids backup; missing match or decent phone runs backup',()=>{const p=person();expect(needsTracerfy(selectOwnerPerson([p],'Joe Smith'))).toBe(false);expect(needsTracerfy(selectOwnerPerson([p],'Jane Doe'))).toBe(true);expect(needsTracerfy(selectOwnerPerson([{...p,phones:[{number:'1',type:'VoIP',score:20}]}],'Joe Smith'))).toBe(true);});
test('known owner uses person lookup; entity uses enhanced owner lookup',()=>{expect(tracerfyRequest({street:'1 Main',ownerName:'Joe Smith'}).body).toMatchObject({find_owner:false,first_name:'Joe',last_name:'Smith'});expect(tracerfyRequest({street:'1 Main',ownerName:'Acme LLC'}).endpoint).toContain('enhanced');expect(tracerfyRequest({street:'1 Main'}).body.find_owner).toBe(true);});
test('Tracerfy persons never mix contacts and misses stay empty',()=>{expect(parseTracerfy({hit:false,persons:[person()]})).toEqual([]);const p=parseTracerfy({hit:true,persons:[{first_name:'Joe',last_name:'Smith',phones:[{number:'123',dnc:true,tcpa:true}]},{first_name:'Jane',last_name:'Doe',emails:[{email:'jane@example.com'}]}]});expect(p[0].emails).toEqual([]);expect(p[1].phones).toEqual([]);expect(p[0].phones[0]).toMatchObject({dnc:true,tcpa:true});});
test('same owner merges deduped sources and never clears DNC; others stay separate',()=>{const a=person();a.phones[0].dnc=true;const b={...person(),phones:[{number:'+13125550100',type:'Mobile',dnc:false,sources:['tracerfy']}]};const merged=mergeSameOwner(a,b);expect(merged.phones).toHaveLength(1);expect(merged.phones[0]).toMatchObject({dnc:true,sources:['batchdata','tracerfy']});expect(mergeSameOwner(a,person('Jane Doe'))).toBe(a);});
test('A/B matching verifies and sorts first; mismatched phone demotes; D/F or invalid hides',()=>{const check={checkedAt:'2026-12-08',nameMatch:true,grade:'A'};const good=applyTrestle({number:'1',type:'Mobile',score:50},check);expect(good.verifiedOwner).toBe(true);expect(rankOwnerPhones([{number:'2',type:'Mobile',score:99},good])[0].number).toBe('1');expect(applyTrestle(good,{...check,nameMatch:false}).lowConfidence).toBe(true);expect(applyTrestle(good,{...check,grade:'D'}).hiddenBad).toBe(true);expect(applyTrestle(good,{...check,isValid:false}).hiddenBad).toBe(true);expect(applyTrestle({number:'1',type:'Mobile'},{checkedAt:'x'}).verifiedOwner).toBe(false);});
test('new confidence signals are +15/+10/-15 with cap unchanged',()=>{const p=person();const identity=selectOwnerPerson([p],'Joe Smith');const base=computeOwnerConfidence({identity,phones:p.phones,emails:[]});const phone={...p.phones[0],verifiedOwner:true,sources:['batchdata','tracerfy']};const boost=computeOwnerConfidence({identity,phones:[phone],emails:[]});expect(boost.score-base.score).toBe(25);const mismatch=computeOwnerConfidence({identity,phones:[{...p.phones[0],trestle:{nameMatch:false,checkedAt:'x'}}],emails:[]});expect(mismatch.score-base.score).toBe(-15);expect(computeOwnerConfidence({identity,phones:[phone],emails:[{address:'a@b.com',status:'valid'}],listingStatus:'active',lastVerifiedAt:new Date().toISOString()}).score).toBe(100);});
test('cache hit and denied reservation never call provider',async()=>{let calls=0;for(const slot of [{cached:true,response:{hit:false}},{allowed:false,reason:'daily_cap'}]){const admin={rpc:async()=>({data:slot})};await cachedProviderCall(admin,'tracerfy','endpoint','key',undefined,false,async()=>{calls++;return {};});}expect(calls).toBe(0);});
test('reservation errors skip without calling provider',async()=>{let calls=0;await cachedProviderCall({rpc:async()=>({error:{message:'failed'}})},'trestle','endpoint','key',undefined,false,async()=>{calls++;});expect(calls).toBe(0);});

test('Trestle verifies at most two phones, caches by phone/name and gracefully skips missing key',async()=>{
 const { verifyTopOwnerPhones }=await import('./trestle.ts');
 const original=(globalThis as any).Deno; const keys:string[]=[];
 (globalThis as any).Deno={env:{get:()=> 'test-only-not-a-real-key'}};
 const admin={rpc:async(_:string,params:any)=>{keys.push(params.p_cache_key);return {data:{cached:true,response:{nameMatch:true,grade:'B',checkedAt:'x'}}};}};
 try {const result=await verifyTopOwnerPhones(admin,[...person().phones,{number:'3125550101',type:'Mobile'},{number:'3125550102',type:'Mobile'}],'Joe Smith',{street:'1 Main'});expect(keys).toHaveLength(2);expect(keys[0]).toBe('3125550100|joe smith');expect(result[0].verifiedOwner).toBe(true);expect(result[2].trestle).toBeUndefined();(globalThis as any).Deno={env:{get:()=>undefined}};keys.length=0;await verifyTopOwnerPhones(admin,person().phones,'Joe Smith',{street:'1 Main'});expect(keys).toHaveLength(0);}finally{(globalThis as any).Deno=original;}
});
test('provider error is logged and cache released without stopping the pipeline',async()=>{
 const writes:any[]=[];const deletes:any[]=[];
 const admin={rpc:async()=>({data:{allowed:true,id:'test'}}),from:(table:string)=>({update:(patch:any)=>({eq:async()=>{writes.push(patch);return {};}}),delete:()=>({eq:()=>({eq:async()=>{deletes.push(table);return {};}})})})};
 expect(await cachedProviderCall(admin,'tracerfy','endpoint','key','lead',false,async()=>{throw new Error('failed');})).toBeNull();expect(writes[0].status).toBe('error');expect(deletes).toEqual(['owner_provider_cache']);
});

test('BatchData balance errors are recognised; other 403s and successes are not',async()=>{
 const { batchDataBalanceError }=await import('./batchData.ts');
 expect(batchDataBalanceError(403,'{"status":{"message":"Insufficient balance. This request can cost up to 0.07 and the available balance is 0.003, which covers 0 records. Add credits."}}')).toEqual({balance:0.003,cost:0.07});
 expect(batchDataBalanceError(402,'Insufficient balance')).toEqual({balance:null,cost:null});
 expect(batchDataBalanceError(403,'Forbidden: token lacks permission')).toBeNull();
 expect(batchDataBalanceError(200,'Insufficient balance')).toBeNull();
});

async function lookupWith(batchStatus:number,tracerfy:(body:any)=>any){
 const { lookupAccurateOwnerContact }=await import('./ownerContactAccuracy.ts');
 const originalDeno=(globalThis as any).Deno; const originalFetch=globalThis.fetch; const tracerfyBodies:any[]=[]; const alerts:any[]=[]; const notifications:any[]=[];
 (globalThis as any).Deno={env:{get:(k:string)=>k==='ZEROBOUNCE_API_KEY'?undefined:'test-only-not-a-real-key'}};
 globalThis.fetch=(async(url:any,init:any)=>{
  const u=String(url);
  if(u.includes('batchdata')) return batchStatus===0?Promise.reject(Object.assign(new Error('timed out'),{name:'TimeoutError'})):new Response(batchStatus===403?'{"status":{"message":"Insufficient balance. This request can cost up to 0.07 and the available balance is 0.003"}}':'down',{status:batchStatus});
  if(u.includes('tracerfy')){const body=JSON.parse(init.body);tracerfyBodies.push(body);const r=tracerfy(body);return r===null?new Response('no',{status:402}):new Response(JSON.stringify(r),{status:200});}
  return new Response('{}',{status:500});
 }) as any;
 const chain:any={eq:()=>chain,then:(f:any)=>f({})};
 const admin={rpc:async(name:string,params:any)=>{if(name==='record_owner_lookup_email_alert'){notifications.push(params);return {data:{should_email:false}};}return name==='reserve_owner_provider_call'?{data:{allowed:true,id:'u'}}:{data:[]};},from:(table:string)=>({update:()=>chain,delete:()=>chain,select:()=>({in:async()=>({data:[]})}),upsert:async(row:any)=>{if(table==='admin_alerts')alerts.push(row);return {};}})};
 try { return { result: await lookupAccurateOwnerContact(admin,{street:'1 Main St',city:'Henderson',state:'NV',zip:'89074'},{listingContactName:'Joe Smith',verifyPhones:false}), tracerfyBodies, alerts, notifications }; }
 finally {(globalThis as any).Deno=originalDeno;globalThis.fetch=originalFetch;}
}
const tracerfyHit={hit:true,persons:[{first_name:'Joe',last_name:'Smith',property_owner:true,phones:[{number:'7025550100',type:'Mobile'}],emails:[]}]};
test('BatchData out of balance falls back to Tracerfy owner search, scores the result and records one alert',async()=>{
 const {result,tracerfyBodies,alerts,notifications}=await lookupWith(403,body=>body.find_owner?tracerfyHit:{hit:false,persons:[]});
 expect(tracerfyBodies.map(b=>b.find_owner)).toEqual([false,true]);
 expect(result.ok).toBe(true);expect(result.providerUsed).toEqual(['tracerfy']);expect(result.ownerSource).toEqual(['tracerfy']);
 expect(result.ownerMatchStatus).toBe('matched');expect(result.phones[0].number).toBe('7025550100');
 expect(alerts).toHaveLength(1);expect(alerts[0]).toMatchObject({kind:'batchdata_insufficient_balance',details:{balance:0.003,cost:0.07}});
 expect(notifications).toHaveLength(1);expect(notifications[0].p_kind).toBe('owner_lookup_fallback');expect(notifications[0].p_details.batchData).toContain('0.003');expect(notifications[0].p_details.tracerfy).toContain('possible owner contact');
});
test('BatchData 5xx or timeout with a Tracerfy miss is a no-match, not an outage, and raises no balance alert',async()=>{
 for(const status of [503,0]){const {result,alerts,notifications}=await lookupWith(status,()=>({hit:false,persons:[]}));expect(result.ok).toBe(true);expect(result.matched).toBe(false);expect(result.providerUsed).toEqual(['tracerfy']);expect(alerts).toHaveLength(0);expect(notifications[0].p_kind).toBe('owner_lookup_fallback');}
});
test('lookup is unavailable only when both providers fail',async()=>{
 const {result,notifications}=await lookupWith(403,()=>null);
 expect(result.ok).toBe(false);expect(result.matched).toBe(false);expect(notifications).toHaveLength(1);expect(notifications[0].p_kind).toBe('owner_lookup_failed');expect(notifications[0].p_details.tracerfy).toContain('HTTP 402');
});
