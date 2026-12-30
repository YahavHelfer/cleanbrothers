import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server.js";
import {
  formatPropertyStartingPrice, getPropertyEstimateRange, parsePropertyEstimate, propertyCleaningPrices,
} from "../src/content/property-cleaning-pricing.ts";
import { createSourceLoader } from "./helpers/source-module.mjs";

test("all published price bands and starting prices match the new price list", () => {
  assert.deepEqual(propertyCleaningPrices.map(({ rooms, before, contractor, after }) => [rooms, before, contractor, after]), [
    [2, [1190, 1990], [1290, 2190], [1490, 2390]],
    [3, [1390, 2290], [1590, 2490], [1790, 2790]],
    [4, [1690, 2790], [1990, 3090], [2190, 3390]],
    [5, [2090, 3190], [2390, 3690], [2690, 3990]],
    [6, [2590, 3790], [2890, 4290], [3190, 4790]],
  ]);
  assert.equal(formatPropertyStartingPrice("before_occupancy"), "דירת 2 חדרים החל מ־1,190 ₪ כולל מע״מ");
  assert.equal(formatPropertyStartingPrice("after_renovation"), "דירת 2 חדרים החל מ־1,490 ₪ כולל מע״מ");
  assert.equal(formatPropertyStartingPrice("contractor_apartment"), "דירת 2 חדרים החל מ־1,290 ₪ כולל מע״מ");
});

test("property estimates stay inside the shared price bands and rise with area and condition", () => {
  for (const row of propertyCleaningPrices) {
    for (const [service, band] of [
      ["before_occupancy", row.before], ["after_renovation", row.after], ["contractor_apartment", row.contractor],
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
  assert.match(calls[0].message, /2,390–3,240 ₪ \(מחיר לצרכן, הערכה ללא התחייבות\)/);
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
    assert.match(message, /2,440–3,290 ₪ \(מחיר לצרכן, הערכה ללא התחייבות\)/);
    assert.equal(message.includes("Abcdefghijkl1234567890"), consent === "accepted");
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0].marketingAttribution.landing_page, "/" + landing);
  assert.equal("propertyEstimate" in calls[0], false);
});

test("opening prices increase by 300 exactly once from the Dec 29 price book, with the previous ceilings in every size and condition band", () => {
  // Locked published price book, before this revision. Keep independent of the new data.
  const original = [
    [55,[1490,1990],[1590,2190],[1790,2390]],
    [75,[1690,2290],[1890,2490],[2090,2790]],
    [95,[1990,2790],[2290,3090],[2490,3390]],
    [115,[2390,3190],[2690,3690],[2990,3990]],
    [140,[2890,3790],[3190,4290],[3490,4790]],
  ];
  for (const [index, [size, ...bands]] of original.entries()) {
    for (const [i, service] of ["before_occupancy","contractor_apartment","after_renovation"].entries()) {
      const [start, end] = bands[i];
      for (let area = 1; area <= size * 1.5 + 1; area++) {
        for (const [level, condition] of ["light","standard","heavy"].entries()) {
          const key = [service, index + 2, area, condition].join(":");
          const actual = getPropertyEstimateRange(parsePropertyEstimate(key));
          const sizeLevel = 100 * area < 85 * size ? 0 : 100 * area > 115 * size ? 2 : 1;
          const low = start + Math.round((end - start) * (sizeLevel + level) / 500) * 50;
          const high = Math.min(end, low + Math.round((end - start) * 3 / 250) * 50);
          assert.deepEqual(actual, area > 1.5 * size ? null : [(low - 600) + 300, high], key);
        }
      }
    }
  }
});
