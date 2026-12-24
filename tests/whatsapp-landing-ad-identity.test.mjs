import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWhatsAppPilotMessage,
  getWhatsAppPilotHref,
  isWhatsAppPilotWindowOpen,
} from "../src/lib/whatsapp-measurement-pilot.ts";

const now = Date.parse("2026-12-01T08:00:00Z");
const env = {
  WHATSAPP_LANDING_ADS_PILOT_START_AT: "2026-12-01T08:00:00Z",
  WHATSAPP_MATTRESS_PILOT_START_AT: "2026-12-01T08:00:00Z",
  WHATSAPP_PROPERTY_CLEANING_PILOT_START_AT: "2026-12-01T08:00:00Z",
  WHATSAPP_MINI_CENTRAL_PILOT_START_AT: "2026-12-01T08:00:00Z",
};
const cases = [
  ["air-conditioner-cleaning", "23984473561", ["832923789588", "832923789726", "833059095512", "832975518463"]],
  ["business-ac-cleaning", "23984473561", ["830161574376"]],
  ["sofa-cleaning", "23993295754", ["828633435253", "828633435487", "831317194280"]],
  ["mattress-cleaning", "24321860077", ["828601551081"]],
  ["before-occupancy-cleaning", "24316104947", ["833450102044"]],
  ["after-renovation-cleaning", "24316104947", ["833395742853"]],
  ["contractor-apartment-cleaning", "24316104947", ["833450334937"]],
  ["mini-central-air-conditioner-cleaning", "24326429732", ["832970587188", "832970559246"]],
];
function tagged(service, campaign, creative) {
  return {
    utm_source: "google", utm_medium: "cpc", utm_campaign: campaign,
    utm_content: creative, gclid: "synthetic_staging_only", landing_page: `/${service}`,
  };
}

for (const [service, campaign, ads] of cases) {
  for (const creative of ads) {
    test(`${creative} requests a token with consent and its exact campaign and ad`, async () => {
      const attribution = tagged(service, campaign, creative);
      const enabled = isWhatsAppPilotWindowOpen(env, now, service, creative);
      assert.equal(enabled, true);
      assert.equal(getWhatsAppPilotHref(service, attribution), `/api/whatsapp/pilot?service=${service}`);
      let calls = 0;
      await buildWhatsAppPilotMessage({
        enabled, service, attribution, consent: "accepted", humanMessage: "Synthetic",
        requestToken: async (payload, consent) => {
          calls++;
          assert.equal(payload.google_ads_campaign_id, campaign);
          assert.equal(payload.utm_content, creative);
          assert.equal(consent.adUserData, "granted");
          return null;
        },
      });
      assert.equal(calls, 1);
      assert.equal(await buildWhatsAppPilotMessage({
        enabled, service, attribution, consent: "rejected", humanMessage: "Synthetic",
        requestToken: async () => { throw new Error("request must not happen"); },
        onGate: (gate) => assert.equal(gate, "consent_unavailable"),
      }), "Synthetic");
    });
  }
}

test("window, path, wrong campaign, and unrelated ads fail closed", () => {
  const [service, campaign, [creative]] = cases[0];
  const attribution = tagged(service, campaign, creative);
  assert.equal(isWhatsAppPilotWindowOpen({}, now, service, creative), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, now + 14 * 86400000, service, creative), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, now, service, "833071999096"), false);
  assert.equal(getWhatsAppPilotHref(service, {...attribution, landing_page: "/air-conditioner-cleaning/tel-aviv"}), null);
  assert.equal(getWhatsAppPilotHref(service, {...attribution, utm_campaign: "23993295754"}), null);
  assert.equal(getWhatsAppPilotHref(service, {...attribution, utm_content: "999999999999"}), null);
});

test("property cleaning uses an independent window and exact service, campaign and landing page", async () => {
  const campaign = "24316104947";
  const service = "contractor-apartment-cleaning";
  const creative = "833450334937";
  const attribution = tagged(service, campaign, creative);
  const otherWindows = { ...env };
  delete otherWindows.WHATSAPP_PROPERTY_CLEANING_PILOT_START_AT;
  assert.equal(isWhatsAppPilotWindowOpen(otherWindows, now, service, creative), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, now + 14 * 86400000, service, creative), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, now, "after-renovation-cleaning", creative), false);
  assert.equal(getWhatsAppPilotHref("after-renovation-cleaning", attribution), null);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, landing_page: "/before-occupancy-cleaning" }), null);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, google_ads_campaign_id: "23984473561" }), null);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, utm_content: "833395742853" }), null);
  for (const gclid of [undefined, "invalid gclid"]) {
    const result = await buildWhatsAppPilotMessage({
      enabled: true, service, attribution: { ...attribution, gclid }, consent: "accepted",
      humanMessage: "Synthetic", requestToken: async () => { throw new Error("request must not happen"); },
      onGate: (gate) => assert.equal(gate, "gclid_missing_or_invalid"),
    });
    assert.equal(result, "Synthetic");
  }
});

test("mattress tracking requires its independent window, creative and landing page", () => {
  const service = "mattress-cleaning";
  const campaign = "24321860077";
  const creative = "828601551081";
  const attribution = tagged(service, campaign, creative);
  assert.equal(isWhatsAppPilotWindowOpen({ WHATSAPP_LANDING_ADS_PILOT_START_AT: env.WHATSAPP_LANDING_ADS_PILOT_START_AT }, now, service, creative), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, now + 14 * 86400000, service, creative), false);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, landing_page: "/sofa-cleaning" }), null);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, utm_campaign: "23993295754" }), null);
  assert.equal(getWhatsAppPilotHref(service, { ...attribution, utm_content: "828633435253" }), null);
  assert.equal(getWhatsAppPilotHref("sofa-cleaning", attribution), null);
});
