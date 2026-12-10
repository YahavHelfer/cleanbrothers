import test from "node:test";
import assert from "node:assert/strict";
import { getWhatsAppPilotHref, isWhatsAppPilotWindowOpen } from "../src/lib/whatsapp-measurement-pilot.ts";
import { requestWhatsAppAttributionToken } from "../src/lib/whatsapp-attribution-request.ts";
test("a new property creative can request proof only on the matching service landing", () => {
  const previous = process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF;
  process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF = "1";
  try {
    const service = "after-renovation-cleaning";
    const attribution = { utm_source:"google", utm_medium:"cpc", utm_campaign:"24316104947", utm_content:"999999999999", landing_page:"/" + service };
    assert.ok(getWhatsAppPilotHref(service, attribution));
    assert.equal(isWhatsAppPilotWindowOpen({},Date.now(),service,attribution.utm_content),true);
    assert.equal(getWhatsAppPilotHref("before-occupancy-cleaning", attribution),null);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF;
    else process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF = previous;
  }
});
test("an older or unavailable CRM cannot supply a verified marker", async () => {
  const token = "A".repeat(22);
  const options = {endpoint:new URL("https://example.invalid"),secret:"test",marketingAttribution:{},timeoutMs:800,requireClickProof:true};
  for (const evidence of [undefined,"click_view"]) {
    const result = await requestWhatsAppAttributionToken({...options,fetchImpl:async()=>({ok:true,status:200,json:async()=>({token,evidence})})});
    assert.equal(result,evidence ? token : null);
  }
});
