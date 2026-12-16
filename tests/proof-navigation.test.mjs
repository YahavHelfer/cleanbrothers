import {test} from "node:test";
import assert from "node:assert/strict";
import {proofServiceForNavigation,buildWhatsAppPilotMessage} from "../src/lib/whatsapp-measurement-pilot.ts";
test("general click requests independent proof only with eligible landing, consent and exact click", async () => {
 process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF="1";
 for(const [service,campaign] of [["air-conditioner-cleaning","23984473561"],["after-renovation-cleaning","24316104947"],["sofa-cleaning","23993295754"]]){
 const a={utm_campaign:campaign,utm_source:"google",utm_medium:"cpc",utm_content:"999000111",landing_page:"/"+service,gclid:"fixture"};
 const resolve=attr=>proofServiceForNavigation("general",attr);
 assert.equal(resolve(a),service);
 assert.equal(resolve({...a,utm_campaign:"1"}),"general");
 assert.equal(resolve({...a,utm_source:"organic"}),"general");
 assert.equal(resolve({...a,landing_page:"/other"}),"general");
 assert.equal(proofServiceForNavigation("window-cleaning",a),"window-cleaning");
 let requests=0;
 const run=(consent,attribution)=>buildWhatsAppPilotMessage({enabled:true,service:resolve(attribution),attribution,consent,humanMessage:"demo",requestToken:async()=>{requests++;return null}});
 assert.equal(await run("rejected",a),"demo");
 assert.equal(await run("accepted",{...a,gclid:""}),"demo");
 assert.equal(requests,0);
 assert.equal(await run("accepted",a),"demo");
 assert.equal(requests,1);
 }
});
