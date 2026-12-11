import assert from "node:assert/strict";
import test from "node:test";
import { buildWhatsAppPilotMessage, getWhatsAppPilotHref, isWhatsAppPilotWindowOpen } from "../src/lib/whatsapp-measurement-pilot.ts";

for (const [service, campaign, creatives] of [
  ["air-conditioner-cleaning", "23984473561", ["833059095512", "832923789588"]],
  ["mini-central-air-conditioner-cleaning", "23984473561", ["834327664447", "834242318081"]],
  ["sofa-cleaning", "23993295754", ["834409259192", "828633435487"]],
]) {
  test(service + " routes current and future ads and preserves the fallback", async () => {
    process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF = "1";
    for (const creative of [...creatives, "123456789"]) {
      const attribution = { utm_source: "google", utm_medium: "cpc", utm_campaign: campaign,
        utm_content: creative, landing_page: "/" + service, gclid: "fixture" };
      assert.ok(getWhatsAppPilotHref(service, attribution));
      assert.ok(isWhatsAppPilotWindowOpen({}, Date.now(), service, creative, campaign));
      assert.equal(getWhatsAppPilotHref(service, { ...attribution, landing_page: "/unrelated" }), null);
      assert.equal(getWhatsAppPilotHref(service, { ...attribution, utm_campaign: "123" }), null);
      let attempts = 0;
      const requestToken = async () => { attempts++; return null; };
      const options = { enabled: true, service, attribution, humanMessage: "hello", requestToken };
      assert.equal(await buildWhatsAppPilotMessage({ ...options, consent: "rejected" }), "hello");
      assert.equal(attempts, 0);
      assert.equal(await buildWhatsAppPilotMessage({ ...options, consent: "accepted" }), "hello");
      assert.equal(attempts, 1);
    }
  });
}
