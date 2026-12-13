import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server.js";
import {
  formatPropertyStartingPrice, getPropertyEstimateRange, parsePropertyEstimate, propertyCleaningPrices,
} from "../src/content/property-cleaning-pricing.ts";
import { createSourceLoader } from "./helpers/source-module.mjs";

test("all published price bands and starting prices match the new price list", () => {
  assert.deepEqual(propertyCleaningPrices.map(({ rooms, before, after }) => [rooms, before, after]), [
    [2, [1500, 2000], [1800, 2400]],
    [3, [1700, 2300], [2000, 2900]],
    [4, [2000, 2800], [2300, 3400]],
    [5, [2400, 3200], [2700, 4000]],
    [6, [2800, 3800], [3200, 4800]],
  ]);
  assert.equal(formatPropertyStartingPrice("before_occupancy"), "החל מ־1,500 ₪");
  assert.equal(formatPropertyStartingPrice("after_renovation"), "החל מ־1,800 ₪");
  assert.equal(formatPropertyStartingPrice("contractor_apartment"), "החל מ־1,500 ₪");
});

test("property estimates stay inside the shared price bands and rise with area and condition", () => {
  for (const row of propertyCleaningPrices) {
    for (const [service, band] of [
      ["before_occupancy", row.before], ["after_renovation", row.after], ["contractor_apartment", row.before],
    ]) {
      const prefix = `${service}:${row.rooms}:`;
      const low = getPropertyEstimateRange(parsePropertyEstimate(prefix + Math.round(row.typicalArea * 0.75) + ":light"));
      const usual = getPropertyEstimateRange(parsePropertyEstimate(prefix + row.typicalArea + ":standard"));
      const high = getPropertyEstimateRange(parsePropertyEstimate(prefix + Math.round(row.typicalArea * 1.3) + ":heavy"));
      assert.ok(band[0] <= low[0] && low[0] < usual[0] && usual[0] < high[0]);
      assert.ok(low[1] < usual[1] && usual[1] < high[1] && high[1] <= band[1]);
    }
  }
  for (const input of ["before_occupancy:house:230:heavy", "after_renovation:4:250:light", "before_occupancy:other:35:standard"]) {
    assert.equal(getPropertyEstimateRange(parsePropertyEstimate(input)), null);
  }
  for (const input of ["invalid:4:90:light", "after_renovation:4:0:light", "after_renovation:4:90.5:heavy", "after_renovation:4:90:heavy:300"]) {
    assert.equal(parsePropertyEstimate(input), null);
  }
});

test("contact API forwards a server-calculated estimate with the existing lead and attribution fields", async () => {
  const submissionId = "11111111-1111-4111-8111-111111111111";
  const calls = [];
  const load = createSourceLoader({
    env: { CRM_WEBHOOK_SECRET: "fixture" },
    mocks: { "@/lib/contact-stages": { recordContactStages() {} } },
    fetchImpl: async (_, init) => {
      calls.push(JSON.parse(init.body));
      return Response.json({
        status: "converted", leadId: "lead-1", eventId: "event-1", created: true,
        duplicate: false, conversionEligible: true, submissionId, conversionTransactionId: submissionId,
      });
    },
  });
  const { POST } = load("src/app/api/contact-lead/route.ts");
  const marketingAttribution = { utm_source: "google", gclid: "fixture-click", google_ads_campaign_id: "24316104947" };
  const send = (propertyEstimate, consent = "accepted") => POST(new NextRequest("https://example.invalid/api/contact-lead", {
    method: "POST",
    headers: { cookie: "cb_analytics_consent=" + consent },
    body: JSON.stringify({
      full_name: "Fixture", phone: "0500000000", service: "after_renovation", message: "נכס פנוי",
      submissionId, propertyEstimate, marketingAttribution,
    }),
  }));
  const response = await send("after_renovation:4:95:standard");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).conversionTransactionId, submissionId);
  assert.match(calls[0].message, /^נכס פנוי\nפרטי מחשבון הניקיון: ניקיון אחרי שיפוץ, 4 חדרים, 95 מ״ר/);
  assert.match(calls[0].message, /2,500–3,150 ₪ \(כולל מע״מ, הערכה ללא התחייבות\)/);
  assert.deepEqual(calls[0].marketingAttribution, marketingAttribution);
  assert.equal(calls[0].referenceId, submissionId);
  await send("before_occupancy:4:95:standard", "rejected");
  assert.equal(calls[1].message, "נכס פנוי");
  assert.equal(calls[1].marketingAttribution, undefined);
});

test("WhatsApp preserves calculator details through the landing-page proof flow and its direct fallback", async () => {
  const landing = "before-occupancy-cleaning";
  const selection = "after_renovation:4:95:heavy";
  const attribution = {
    utm_source: "google", utm_medium: "cpc", utm_campaign: "24316104947",
    utm_content: "833450102044", gclid: "fixture-click", landing_page: "/" + landing,
  };
  const calls = [];
  const load = createSourceLoader({
    env: { CRM_WEBHOOK_SECRET: "fixture", NEXT_PUBLIC_PROPERTY_CLICK_PROOF: "1" },
    mocks: {
      "@/lib/contact-stages": { recordContactStages() {} },
      "next/server": { NextResponse: { redirect: (url, status) => new Response(null, { status, headers: { Location: url } }) }, after() {} },
    },
    browser: { window: { location: { origin: "https://example.invalid" } } },
    fetchImpl: async (_, init) => {
      calls.push(JSON.parse(init.body));
      return Response.json({ token: "Abcdefghijkl1234567890", evidence: "click_view" });
    },
  });
  const { prepareWhatsAppNavigation } = load("src/lib/whatsapp-click-context.ts");
  const { GET } = load("src/app/api/whatsapp/pilot/route.ts");
  const anchor = { href: "https://wa.me/972559577731", dataset: { propertyEstimate: selection } };
  prepareWhatsAppNavigation(anchor, landing);
  assert.match(new URL(anchor.href).searchParams.get("text"), /ניקיון אחרי שיפוץ[\s\S]+95 מ״ר/);
  prepareWhatsAppNavigation(anchor, landing, attribution);
  const destination = new URL(anchor.href, "https://example.invalid");
  assert.equal(destination.searchParams.get("service"), landing);
  assert.equal(destination.searchParams.get("estimate"), selection);

  for (const consent of ["accepted", "rejected"]) {
    const response = await GET(new NextRequest(destination, {
      headers: { cookie: `cb_analytics_consent=${consent}; cb_first_touch_attribution=${encodeURIComponent(JSON.stringify(attribution))}` },
    }));
    const message = new URL(response.headers.get("Location")).searchParams.get("text");
    assert.match(message, /ניקיון אחרי שיפוץ[\s\S]+95 מ״ר/);
    assert.match(message, /2,650–3,300 ₪ \(כולל מע״מ, הערכה ללא התחייבות\)/);
    assert.equal(message.includes("Abcdefghijkl1234567890"), consent === "accepted");
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0].marketingAttribution.landing_page, "/" + landing);
  assert.equal("propertyEstimate" in calls[0], false);
});
