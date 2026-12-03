import assert from "node:assert/strict";
import test from "node:test";
import {
  buildWhatsAppPilotMessage,
  isWhatsAppPilotAttribution,
  isWhatsAppPilotWindowOpen,
} from "../src/lib/whatsapp-measurement-pilot.ts";

const miniService = "mini-central-air-conditioner-cleaning";
const originalEnd = Date.parse("2026-12-03T10:03:00Z");
const extendedEnd = Date.parse("2026-12-17T10:03:00Z");
const env = {
  WHATSAPP_MINI_CENTRAL_PILOT_START_AT: "2026-11-19T10:03:00Z",
  WHATSAPP_MINI_CENTRAL_PILOT_EXTENSION_START_AT: "2026-12-03T10:03:00Z",
  WHATSAPP_TEL_AVIV_PILOT_START_AT: "2026-12-01T12:11:00Z",
  WHATSAPP_LANDING_ADS_PILOT_START_AT: "2026-12-02T07:20:31Z",
  WHATSAPP_WALL_WASH_PILOT_START_AT: "2026-11-19T10:03:00Z",
  WHATSAPP_ATTRIBUTION_PILOT_ENABLED: "1",
};

test("mini-central remains open through its original cutoff and closes at the extended cutoff", () => {
  assert.equal(isWhatsAppPilotWindowOpen(env, Date.parse(env.WHATSAPP_MINI_CENTRAL_PILOT_START_AT) - 1, miniService), false);
  assert.equal(isWhatsAppPilotWindowOpen(env, originalEnd - 1, miniService), true);
  assert.equal(isWhatsAppPilotWindowOpen(env, originalEnd, miniService), true);
  assert.equal(isWhatsAppPilotWindowOpen(env, extendedEnd - 1, miniService), true);
  assert.equal(isWhatsAppPilotWindowOpen(env, extendedEnd, miniService), false);
});

test("an extension must match the original cutoff and cannot carry over when the start changes", () => {
  for (const value of [undefined, "invalid", "2026-12-03T10:03:01Z"]) {
    assert.equal(isWhatsAppPilotWindowOpen({
      ...env,
      WHATSAPP_MINI_CENTRAL_PILOT_EXTENSION_START_AT: value,
    }, originalEnd, miniService), false);
  }

  const reopened = { ...env, WHATSAPP_MINI_CENTRAL_PILOT_START_AT: "2026-12-03T10:30:00Z" };
  const newStart = Date.parse(reopened.WHATSAPP_MINI_CENTRAL_PILOT_START_AT);
  assert.equal(isWhatsAppPilotWindowOpen(reopened, originalEnd, miniService), false);
  assert.equal(isWhatsAppPilotWindowOpen(reopened, newStart, miniService), true);
  assert.equal(isWhatsAppPilotWindowOpen(reopened, Date.parse("2026-12-17T10:30:00Z"), miniService), false);
});

test("Tel Aviv, the landing-ad cohort and wall wash keep their original cutoffs", () => {
  const unaffected = [
    ["2026-12-15T12:11:00Z", "air-conditioner-cleaning", "833071999096"],
    ["2026-12-16T07:20:31Z", "sofa-cleaning", "828633435253"],
    ["2026-12-03T10:03:00Z", "air-conditioner-cleaning", "cb_wa_site_pilot_ac_831708035924"],
  ];
  for (const [end, service, creative] of unaffected) {
    const cutoff = Date.parse(end);
    assert.equal(isWhatsAppPilotWindowOpen(env, cutoff - 1, service, creative), true);
    assert.equal(isWhatsAppPilotWindowOpen(env, cutoff, service, creative), false);
  }
});

test("mini-central token issuance still requires accepted cookies, a click ID and known campaign/creative", async () => {
  const attribution = {
    utm_source: "google",
    utm_medium: "cpc",
    utm_campaign: "24326429732",
    utm_content: "832970559246",
    gclid: "synthetic-click_123",
  };
  const message = "Synthetic local test";
  const issuedCalls = [];
  const args = {
    enabled: isWhatsAppPilotWindowOpen(env, originalEnd, miniService, attribution.utm_content),
    service: miniService,
    humanMessage: message,
    requestToken: async (...request) => {
      issuedCalls.push(request);
      return "0123456789abcdefghijkl";
    },
  };

  for (const creative of ["829563936387", "828718026646", "832970587188", "832970559246"]) {
    assert.equal(isWhatsAppPilotAttribution(miniService, { ...attribution, utm_content: creative }), true);
  }

  assert.match(await buildWhatsAppPilotMessage({ ...args, attribution, consent: "accepted" }), /0123456789abcdefghijkl/);
  assert.equal(issuedCalls.length, 1);
  assert.equal(issuedCalls[0][0].google_ads_campaign_id, "24326429732");

  for (const consent of ["rejected", undefined]) {
    assert.equal(await buildWhatsAppPilotMessage({ ...args, attribution, consent }), message);
  }
  for (const values of [{ gclid: "" }, { gclid: "bad click" }, { utm_content: "999999999999" }, { utm_campaign: "23984473561" }]) {
    assert.equal(await buildWhatsAppPilotMessage({ ...args, attribution: { ...attribution, ...values }, consent: "accepted" }), message);
  }
  assert.equal(issuedCalls.length, 1);
});
