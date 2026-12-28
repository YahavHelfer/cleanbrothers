const process={env:{NODE_ENV:"production",CRM_LEAD_ENDPOINT:"https://fixture.invalid/lead",CRM_WEBHOOK_SECRET:"fixture"}};
const cache={};
function get(key){if(cache[key])return cache[key].exports;const entry={exports:{}};cache[key]=entry;modules[key](entry,entry.exports);return entry.exports}
const $=id=>document.getElementById(id);
const localStore=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key),clear:()=>data.clear()}};
Object.defineProperty(window,"localStorage",{value:localStore()});
Object.defineProperty(window,"sessionStorage",{value:localStore()});
const jar=new Map();
Object.defineProperty(document,"cookie",{get:()=>Array.from(jar,([key,value])=>key+"="+value).join("; "),set:value=>{
 const [item,...flags]=value.split("; ");const [name,content]=item.split("=");
 if(flags.includes('Max-Age=0'))jar.delete(name);else jar.set(name,content);
}});
const seen=new Set();
let requests=0,analytics=0,ads=0,meta=0,blocked=0,status='ready',lost=false;
function refresh(){
 $("results").textContent='POST '+requests+' | CRM '+seen.size+' | GA4 '+analytics+' | Ads '+ads+' | Meta '+meta+'\n'+status+' · network blocked '+blocked;
}
window.gtag=(type,name)=>{if(type==="event"){if(name==="generate_lead")analytics++;if(name==="conversion")ads++;refresh();}};
window.fbq=(type,name)=>{if(type==="track"&&name==="Lead")meta++;refresh()};
window.fetch=async(url,init)=>{
 if(url==="/api/contact-stages")return new Response(null,{status:204});
 if(url===process.env.CRM_LEAD_ENDPOINT){
  const {referenceId:id}=JSON.parse(init.body);
  const duplicate=seen.has(id);seen.add(id);status=duplicate?"duplicate_submission":"converted";refresh();
  return Response.json({leadId:"demo-lead",eventId:"demo-event",status,conversionEligible:true,created:!duplicate,duplicate,submissionId:id,conversionTransactionId:id});
 }
 if(url==="/api/contact-lead"){
  requests++;refresh();
  const origin="https://local.invalid";
  // A browser-created Request strips the Origin header. Reconstruct the
  // server-side NextRequest shape in memory without issuing a fetch.
  const request={json:async()=>JSON.parse(init.body), headers:new Headers({...init.headers,origin}),
     nextUrl:new URL(origin+url),cookies:{get:key=>jar.has(key)?{value:jar.get(key)}:undefined}};
  const response=await get('src/app/api/contact-lead/route.ts').POST(request);
  if($('loss').checked&&!lost){lost=true;status="reply lost";refresh();throw Error("Simulated loss")}
  return response
 }
 blocked++;refresh();throw Error('network disabled');
};
const React=get('react'), render=get('react-dom/client').createRoot($("root")), view=React.createElement;
const {ContactForm}=get('src/components/ContactForm.tsx');
const {GoogleAdsTag}=get("src/components/GoogleAdsTag.tsx");
const {MarketingAttributionTracker}=get("src/components/MarketingAttributionTracker.tsx");
const Brief=get("src/components/PropertyDirect.tsx").default;
const consent=get('src/lib/consent.ts');
function ready(){if(window.fixtureTag){window.fixtureTag.onLoad();window.fixtureTag.onReady()}refresh()}
function reset(){
 window.fixtureTag=undefined;window.__cleanBrothersGAConfigured=false;
 requests=analytics=ads=meta=blocked=0;status='ready';lost=false;seen.clear();jar.clear();sessionStorage.clear();
 consent.updateConsent($('choice').value);
 render.render(view('div',{key:Math.random()},view(GoogleAdsTag,{adsId:'demo',phoneConversionId:'demo',phoneConversionNumber:'0000000000',phoneConversionCssClass:'demo'}),view(MarketingAttributionTracker),$('mode').value==="brief"?view("div",{id:"brief"},view(Brief,{service:'before_occupancy',code:'0003110!21010',onSaved:()=>{}})):view(ContactForm,{initialService:"before_occupancy",propertyEstimateEnabled:true})));
 setTimeout(()=>{const details=document.querySelector("details");if(details)details.open=true;},60);
 refresh();
}
function run(){
 if(!$("delay").checked)ready();
 const form=document.querySelector('#root form');
 if(!form)return;
 const details=document.querySelector("details");if(details)details.open=true;
 for(const [name,value] of Object.entries({fullName:'Synthetic QA',full_name:'Synthetic QA',phone:'0500000000',city:'בדיקה'})){
   const el=form.elements.namedItem(name);if(!el||el.value===value)continue;
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,value);
   el.dispatchEvent(new Event("input",{bubbles:true}));
 }
 setTimeout(()=>{form.requestSubmit();form.requestSubmit();},30)
}
$('run').onclick=run;$('ready').onclick=ready;$('reset').onclick=reset;
$('choice').onchange=()=>consent.updateConsent($('choice').value);
$('mode').onchange=reset;
reset();
