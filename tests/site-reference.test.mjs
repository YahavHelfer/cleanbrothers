import {test} from "node:test";
import assert from "node:assert/strict";
import {createSourceLoader} from "./helpers/source-module.mjs";

const origin="https://www.cleanbrothers.co.il";
const ref="Abcdefghijkl1234567890";
const calls=[];
const load=createSourceLoader({
 env:{CRM_WEBHOOK_SECRET:"synthetic"},
 browser:{window:{location:{origin},matchMedia:()=>({matches:false})},document:{querySelector:()=>null}},
 mocks:{"next/server":{after:()=>{},NextResponse:{redirect:(href,status)=>new Response(null,{status,headers:{Location:href}})}}},
 fetchImpl:async(url,options)=>{
   calls.push(JSON.parse(options.body));
   return Response.json({token:ref,evidence:"pending_click_view"});
 }
});
const {prepareWhatsAppNavigation,whatsappButtonLocations}=load("src/lib/whatsapp-click-context.ts");
const {whatsappMessages}=load("src/lib/whatsapp-messages.ts");
const {GET}=load("src/app/api/whatsapp/pilot/route.ts");
async function run(path,service,location,consent="accepted",dataset={},gclid="demo",headers={}){
 const anchor={href:"https://wa.me/972559577731",dataset:{whatsappLocation:location,...dataset}};
 const attr={gclid,landing_page:path};
 prepareWhatsAppNavigation(anchor,service,attr,true);
 const url=new URL(anchor.href,origin);
 assert.equal(url.searchParams.get("site"),"1");
 assert.ok(!url.href.includes("demo"));
 const response=await GET({method:"GET",nextUrl:url,headers:new Headers(headers),cookies:{get:key=>({value:key==="cb_analytics_consent"?consent:encodeURIComponent(JSON.stringify(attr))})}});
 assert.equal(response.status,307);
 const result=new URL(response.headers.get("location"));
 assert.equal(result.hostname,"wa.me");
 return result.searchParams.get("text");
}
test("site reference works across every registered service and location",async()=>{
 for(const [service,message] of Object.entries(whatsappMessages)){
  for(const loc of [...whatsappButtonLocations,"service_card"]){
   const path=loc==="hero"?"/":"/about";
   const body=await run(path,service,loc);
   assert.equal(body,message+"\n\nמספר פנייה אוטומטי: CB-"+ref);
   assert.equal(calls.at(-1).marketingAttribution.landing_page,path);
   assert.equal(calls.at(-1).marketingAttribution.gclid,"demo");
  }
 }
});
test("consent, prefetch, cross-site, ordinary visits and brief answers",async()=>{
 const n=calls.length;
 for(const consent of ["rejected","unknown","analytics","marketing"]){
   assert.equal(await run("/","general","hero",consent),whatsappMessages.general);
 }
 for(const h of [{purpose:"prefetch"},{"sec-fetch-site":"cross-site"}])assert.equal(await run("/","general","hero","accepted",{},"demo",h),whatsappMessages.general);
 assert.equal(calls.length,n);
 assert.match(await run("/about","general","header","accepted",{},""),/CB-/);
 assert.deepEqual(Object.keys(calls.at(-1).marketingAttribution),["landing_page"]);
 const body=await run("/","after-renovation-cleaning","quote","accepted",{propertyBrief:"0003110~2026-12-28!21010"});
 assert.match(body,/28\/12\/2026/);assert.match(body,/פרימיום/);assert.equal(body.split("CB-").length,2);
});
