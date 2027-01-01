import assert from 'node:assert/strict';
import test from 'node:test';
import {createSourceLoader} from './helpers/source-module.mjs';
const load=createSourceLoader();
const {miniQuote,verifyMini}=load("src/lib/mini-price.ts");
const {miniCode,miniMessage}=load("src/lib/mini-message.ts");
const {isUnalignedAcOffer,alignAcPriceCopy}=load('src/content/ac-price-revision.ts');
test('mini totals incl VAT. One bundle shared by all systems, WA uses verified choices only',()=>{
 for(const [i,totals] of [[450,890],[900,1340],[1350,1790],[1800,2240]].entries()){
  for(const count of [undefined,1,3,6]){
   const q=miniQuote({systems:i+1,ducts:count?'upTo6':'none',ductCount:count});
   assert.equal(q.total,totals[count?1:0]);
   const c=miniCode(verifyMini(q),'פתח תקווה');
   assert.ok(miniMessage(c).includes(totals[count?1:0].toLocaleString('en-US')+' ₪'));
   assert.ok(miniMessage(c).includes('פתח תקווה'));
   assert.equal(miniMessage(c+'|extra'),null);
   assert.throws(()=>verifyMini({...q,total:q.total+1}));
   assert.throws(()=>verifyMini({...q,version:'stale'}));
   assert.ok(!miniMessage(miniCode(q,'private address')).includes('private'));
  }
 }
});
test('manual review, type validation and count beyond shared capacity',()=>{
 for(const x of [{systems:2,ducts:'over6',ductCount:4+4},{systems:'more',ducts:'none'},{systems:1,ducts:'only'},{systems:1,ducts:'upTo6',accessCheck:true},{systems:2,ducts:'unknown'},{systems:'unknown',ducts:'none'}]){
   const q=miniQuote(x);assert.equal(q.total,null);assert.doesNotMatch(miniMessage(miniCode(q,'')),/₪/);
 }
 for(const x of [0,-1,2.1,5,NaN,"3"])assert.throws(()=>miniQuote({systems:x,ducts:'none'}));
 for(const n of [0,8,1.1])assert.throws(()=>miniQuote({systems:2,ducts:'upTo6',ductCount:n}));
});
test('only approved offer can be projected, do not convert other services',()=>{
 for(const x of [{h1:'מיני מרכזי',description:'440 ₪ לתעלה'},{h1:'מיני מרכזי',description:'מחיר החל מ־450 ₪'},{h1:'מיני מרכזי',currentPrice:440},{h1:'ניקוי תעלות בלבד',currentPrice:'440'}])assert.equal(isUnalignedAcOffer(x),true);
 assert.equal(isUnalignedAcOffer({h1:'ניקוי ספה',price:440}),false);
 for(const old of ['מיני מרכזי ב־500 ₪, 120 ₪ לכל תעלה.','מיני מרכזי החל מ־500 ₪. תוספת תעלות 150 ₪ לכל תעלה.']){
 const next=alignAcPriceCopy(old,'home');assert.equal(next.split('440').length,2);assert.equal(next.split('450').length,2);assert.equal(alignAcPriceCopy(next,'home'),next);
 }
});
test('consent and review isolate GA4. Events contain only offer categories and no contact data',()=>{
 for(const mode of ['unknown','accepted','analytics','marketing','rejected']){
   const calls=[];const runner=createSourceLoader({browser:{window:{gtag:(...args)=>calls.push(args),localStorage:{getItem:()=>mode}}, document:{cookie:''}}});
   const {miniEvent}=runner("src/lib/mini-events.ts");
   const choice={...miniQuote({systems:2,ducts:'upTo6'}),city:"private draft",message:'private draft'};
   miniEvent('mini_systems',choice,true);miniEvent('generate_lead',choice,false);miniEvent('mini_video_step',choice,false,9);
   assert.equal(calls.length,0);
   miniEvent('mini_systems',choice,false);
   assert.equal(calls.length,['accepted','analytics'].includes(mode)?1:0);
   assert.ok(!JSON.stringify(calls).includes('private'));
 }
});
test('WA consent redirect and direct mode keep validated quantity, optional city, and price',()=>{
 const {prepareWhatsAppNavigation}=createSourceLoader({browser:{window:{location:{origin:'https://app.test'}}}})('src/lib/whatsapp-click-context.ts');
 const code=miniCode(miniQuote({systems:2,ducts:'upTo6',ductCount:6}),'פתח תקווה');
 for(const ref of [false,true]){
   const a={href:'https://wa.me/?text=example',dataset:{miniVisit:code}};
   prepareWhatsAppNavigation(a,"mini-central-air-conditioner-cleaning",{},ref);
   const u=new URL(a.href,"https://app.test");
   if(ref){assert.equal(u.pathname,'/api/whatsapp/pilot');assert.equal(u.searchParams.get('mini'),code)}
   else {assert.equal(u.hostname,'wa.me');assert.match(u.searchParams.get('text'),/1,340/)}
 }
});
