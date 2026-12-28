import test from "node:test";
import assert from "node:assert/strict";
import {createSourceLoader} from "./helpers/source-module.mjs";
test("a new consented click stays separate from the acquisition cookie",()=>{
 let consent=true;
 const jar=new Map();
 const document={get cookie(){return Array.from(jar,([k,v])=>k+"="+v).join("; ")},set cookie(s){const [k,v]=s.split(";")[0].split("=");jar.set(k,v)}};
 const location=new URL("https://www.cleanbrothers.co.il/sofa-cleaning?utm_campaign=old");
 const load=createSourceLoader({browser:{window:{location},document},fetchImpl:async()=>new Response(),mocks:{"@/lib/consent":{hasAnalyticsConsent:()=>consent,hasAdStorageConsent:()=>consent}}});
 const m=load("src/lib/marketing-attribution.ts");
 m.captureFirstTouchMarketingAttribution();
 location.pathname="/after-renovation-cleaning";
 location.search="?utm_campaign=24316104947&utm_source=google&utm_medium=cpc&utm_content=123&gclid=demo";
 m.captureFirstTouchMarketingAttribution();
 location.search="";location.pathname="/contact";
 m.captureFirstTouchMarketingAttribution();
 assert.equal(JSON.parse(decodeURIComponent(jar.get("cb_first_touch_attribution"))).utm_campaign,"old");
 assert.equal(m.getStoredMarketingAttribution().gclid,"demo");
 assert.equal(m.getStoredMarketingAttribution().landing_page,"/after-renovation-cleaning");
 consent=false;
 assert.equal(Object.keys(m.getStoredMarketingAttribution()).length,0);
});

test("a new numeric Google campaign ID supersedes an older click for forms, without inheriting its click identifier", async () => {
  const { makeHarness } = await import("./helpers/contact-lead-harness.mjs");
  const h = makeHarness({
    consent: "accepted", city: "QA", slug: "test", fields: { gclid: "qa_old", utm_campaign: "qa_original" },
  });
  h.capture();
  h.location.search = "?google_ads_campaign_id=123456";
  h.capture();
  h.location.search = "";
  const { delivered } = await h.submit();
  assert.deepEqual(delivered[0].marketingAttribution, { google_ads_campaign_id: "123456", landing_page: h.path });
});

test("blocked cookie storage cannot break consent initialization or the lead form", async () => {
  const { makeHarness } = await import("./helpers/contact-lead-harness.mjs");
  const h = makeHarness({ consent: "accepted", city: "QA", slug: "test", fields: { gclid: "qa_old" }, cookiesBlocked: true });
  h.capture();
  const { delivered, formStatus } = await h.submit();
  assert.equal(formStatus, 200);
  assert.equal(delivered[0].marketingAttribution, undefined);
});
