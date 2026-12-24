import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { getWhatsAppPilotHref, isWhatsAppPilotWindowOpen } from "../src/lib/whatsapp-measurement-pilot.ts";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const token = "Abcdefghijkl1234567890";
const service = "mini-central-air-conditioner-cleaning";
const attribution = {
  utm_source: "google",
  utm_medium: "cpc",
  utm_campaign: "24326429732",
  utm_content: "829563936387",
  gclid: "synthetic_click_id",
};
const telAvivService = "air-conditioner-cleaning";
const telAviv = {
  ...attribution,
  utm_campaign: "23984473561",
  utm_content: "833071999096",
  landing_page: "/air-conditioner-cleaning/tel-aviv",
};

function harness({ ageDays = 1, review = false, response, logFailure = false, secret = "synthetic_secret", telAvivStart } = {}) {
  const logs = [];
  const requests = [];
  const afterResponse = [];
  const env = {
    VERCEL_ENV: review ? "preview" : "production",
    WHATSAPP_MINI_CENTRAL_PILOT_START_AT: new Date(Date.now() - ageDays * 86400000).toISOString(),
    WHATSAPP_TEL_AVIV_PILOT_START_AT: telAvivStart,
    CRM_WEBHOOK_SECRET: secret,
  };
  const cache = new Map();
  function load(path) {
    if (cache.has(path)) return cache.get(path).exports;
    const javascript = ts.transpileModule(readFileSync(path, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const loadedModule = { exports: {} };
    cache.set(path, loadedModule);
    function require(name) {
      if (name === "next/server") {
        return { after: callback => afterResponse.push(callback), NextResponse: { redirect: (url, status) => new Response(null, { status, headers: { Location: url } }) } };
      }
      const file = name.startsWith("@/") ? resolve(src, name.slice(2)) : resolve(dirname(path), name);
      return load(file.endsWith(".ts") ? file : file + ".ts");
    }
    function fakeFetch(url, options) {
      requests.push({ url, options });
      assert.equal(typeof response, "function", "Unexpected CRM request");
      return response(options);
    }
    const logger = {
      info(line) {
        if (logFailure) throw new Error("synthetic log sink unavailable");
        logs.push(line);
      },
    };
    new Function("require", "module", "exports", "process", "fetch", "console", javascript)(
      require, loadedModule, loadedModule.exports, { env }, fakeFetch, logger,
    );
    return loadedModule.exports;
  }
  const route = load(resolve(src, "app/api/whatsapp/pilot/route.ts"));
  return {
    logs, requests,
    run({ consent = "accepted", marker = attribution, headers, method = "GET", requestedService = service } = {}) {
      return route.GET({
        method,
        headers: new Headers(headers),
        nextUrl: new URL(`https://site.invalid/api/whatsapp/pilot?service=${requestedService}`),
        cookies: {
          get(name) {
            if (name === "cb_analytics_consent") return consent ? { value: consent } : undefined;
            if (name === "cb_first_touch_attribution") return { value: encodeURIComponent(JSON.stringify(marker)) };
          },
        },
      });
    },
  };
}

function readObservation(logs) {
  assert.equal(logs.length, 1);
  const record = JSON.parse(logs[0]);
  assert.deepEqual(Object.keys(record).sort(), ["at","blocker","cohort", "event", "gate","generic_landing", "redirect", "token_request"]);
  assert.equal(record.event, "whatsapp_pilot_v1");
  assert.equal(record.redirect, "issued");
  assert.ok(Date.parse(record.at));
  assert.equal(typeof record.generic_landing,"boolean");
  assert.ok([record.gate,"campaign_missing","source_medium","creative_missing","landing_service_mismatch","cohort_mismatch"].includes(record.blocker));
  const {cohort,event,gate,redirect,token_request}=record;
  return {cohort,event,gate,redirect,token_request};
}

const success = () => Response.json({ token });

test("Tel Aviv is scoped to the exact ad, campaign, service and landing page", () => {
  assert.equal(getWhatsAppPilotHref(telAvivService, telAviv), "/api/whatsapp/pilot?service=air-conditioner-cleaning");
  for (const overrides of [
    { utm_content: "833071999097" }, { utm_campaign: "24326429732" },
    { google_ads_campaign_id: "24326429732" }, { landing_page: "/air-conditioner-cleaning" },
    { utm_source: "other" },
  ]) assert.equal(getWhatsAppPilotHref(telAvivService, { ...telAviv, ...overrides }), null);
  assert.equal(getWhatsAppPilotHref(service, telAviv), null);
});

test("the Tel Aviv window is opt-in, UTC, and ends exactly after 14 days", () => {
  const value = "2026-12-10T07:00:00Z";
  const start = Date.parse(value);
  const settings = { WHATSAPP_TEL_AVIV_PILOT_START_AT: value };
  const open = (env, at) => isWhatsAppPilotWindowOpen(env, at, telAvivService, telAviv.utm_content);
  assert.equal(open({}, start), false);
  assert.equal(open({ WHATSAPP_TEL_AVIV_PILOT_START_AT: "2026-02-30T07:00:00Z" }, Date.parse("2026-03-02T07:00:00Z")), false);
  assert.equal(open(settings, start - 1), false);
  assert.equal(open(settings, start), true);
  assert.equal(open(settings, start + 14 * 86_400_000 - 1), true);
  assert.equal(open(settings, start + 14 * 86_400_000), false);
});

test("configuring Tel Aviv does not change routing or windows for the six existing ads", () => {
  const now = Date.parse("2026-12-10T07:00:00Z");
  const existing = {
    WHATSAPP_ATTRIBUTION_PILOT_ENABLED: "1",
    WHATSAPP_ATTRIBUTION_PILOT_START_AT: "2026-12-09T07:00:00Z",
    WHATSAPP_ATTRIBUTION_PILOT_END_AT: "2026-12-11T07:00:00Z",
    WHATSAPP_WALL_WASH_PILOT_START_AT: "2026-12-09T07:00:00Z",
    WHATSAPP_MINI_CENTRAL_PILOT_START_AT: "2026-12-09T07:00:00Z",
  };
  const withTelAviv = { ...existing, WHATSAPP_TEL_AVIV_PILOT_START_AT: "2026-12-10T07:00:00Z" };
  for (const [destination, campaign, content] of [
    [telAvivService, telAviv.utm_campaign, "cb_wa_site_pilot_ac_829688140730"],
    [telAvivService, telAviv.utm_campaign, "cb_wa_site_pilot_ac_wash_20261119"],
    [telAvivService, telAviv.utm_campaign, "cb_wa_site_pilot_ac_831708035924"],
    [service, attribution.utm_campaign, "832970587188"],
    [service, attribution.utm_campaign, "832970559246"],
  ]) {
    assert.equal(getWhatsAppPilotHref(destination, { ...attribution, utm_campaign: campaign, utm_content: content }),
      `/api/whatsapp/pilot?service=${destination}`);
    for (const at of [now, now + 14 * 86_400_000]) {
      assert.equal(isWhatsAppPilotWindowOpen(withTelAviv, at, destination, content),
        isWhatsAppPilotWindowOpen(existing, at, destination, content));
    }
  }
  // The sixth ad has no pilot suffix; ordinary navigation remains direct.
  assert.equal(getWhatsAppPilotHref(telAvivService, {}), null);
});

test("Tel Aviv redirects with one reference only on a consented, eligible click", async () => {
  const utcStart = days => new Date(Date.now() - days * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  for (const [options, input, eligible] of [
    [{ telAvivStart: utcStart(1), response: success }, {}, true],
    [{ telAvivStart: utcStart(1) }, { consent: "rejected" }, false],
    [{ telAvivStart: utcStart(1) }, { marker: { ...telAviv, gclid: "", gbraid: "synthetic_braid" } }, false],
    [{ telAvivStart: utcStart(14) }, {}, false],
    [{}, {}, false],
    [{ telAvivStart: utcStart(1) }, { marker: { ...telAviv, landing_page: "/air-conditioner-cleaning/another-city" } }, false],
  ]) {
    const probe = harness(options);
    const response = await probe.run({ marker: telAviv, requestedService: telAvivService, ...input });
    assert.equal(response.status, 307);
    const destination = new URL(response.headers.get("location"));
    assert.equal(destination.hostname, "wa.me");
    assert.equal(destination.searchParams.get("text").split(token).length - 1, eligible ? 1 : 0);
    assert.equal(probe.requests.length, eligible ? 1 : 0);
    if (eligible) {
      const payload = JSON.parse(probe.requests[0].options.body);
      assert.deepEqual(payload.marketingAttribution, { ...telAviv, google_ads_campaign_id: "23984473561" });
      assert.equal(payload.consentSnapshot.adUserData, "granted");
      assert.equal(readObservation(probe.logs).cohort, "tel_aviv");
    }
  }
});

test("a consented GCLID request returns the existing redirect and emits one category-only record", async () => {
  const testCase = harness({ response: success });
  const response = await testCase.run();
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("cache-control"), "no-store, private");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.match(new URL(response.headers.get("location")).searchParams.get("text"), new RegExp(token));
  assert.equal(testCase.requests.length, 1);
  const upstream = JSON.parse(testCase.requests[0].options.body);
  assert.equal(upstream.marketingAttribution.gclid, attribution.gclid);
  assert.equal(upstream.marketingAttribution.google_ads_campaign_id, attribution.utm_campaign);
  assert.equal(upstream.consentSnapshot.adUserData, "granted");
  assert.deepEqual(readObservation(testCase.logs), {
    event: "whatsapp_pilot_v1", gate: "eligible", cohort: "mini_central", token_request: "issued", redirect: "issued",
  });
  for (const ignored of [token, attribution.gclid, attribution.utm_campaign, attribution.utm_content, "synthetic_secret", "wa.me"]) {
    assert.equal(testCase.logs[0].includes(ignored), false);
  }
});

test("consented campaign, time-window, and GCLID skips preserve the fallback", async () => {
  for (const [options, input, expected] of [
    [{}, { marker: { ...attribution, utm_content: "unapproved" } }, "campaign_not_approved"],
    [{ ageDays: 14 }, {}, "pilot_closed_or_disabled"],
    [{}, { marker: { ...attribution, gclid: "", gbraid: "synthetic_braid" } }, "gclid_missing_or_invalid"],
    [{}, { marker: { ...attribution, gclid: "not valid!" } }, "gclid_missing_or_invalid"],
  ]) {
    const testCase = harness(options);
    const response = await testCase.run(input);
    assert.equal(response.status, 307);
    assert.ok(!response.headers.get("location").includes(token));
    assert.equal(testCase.requests.length, 0);
    assert.equal(readObservation(testCase.logs).gate, expected);
    assert.equal(readObservation(testCase.logs).token_request, "not_attempted");
  }
});

test("declined and absent consent generate a redirect with no measurement and no token request", async () => {
  for (const consent of ["declined", "", "unknown"]) {
    const testCase = harness();
    const response = await testCase.run({ consent });
    assert.equal(response.status, 307);
    assert.ok(!response.headers.get("location").includes(token));
    assert.deepEqual(testCase.requests, []);
    assert.deepEqual(testCase.logs, []);
  }
});

test("preview, explicit prefetch, prerender and HEAD generate no measurement", async () => {
  const preview = harness({ review: true });
  assert.equal((await preview.run()).status, 403);
  assert.deepEqual(preview.logs, []);
  assert.deepEqual(preview.requests, []);
  for (const input of [
    { headers: { "sec-purpose": "prefetch;prerender" } },
    { headers: { purpose: "prefetch" } },
    { method: "HEAD" },
  ]) {
    const testCase = harness({ response: success });
    const response = await testCase.run(input);
    assert.equal(response.status, 307);
    const fallback = await harness().run({ consent: "declined" });
    assert.equal(response.headers.get("location"), fallback.headers.get("location"));
    assert.deepEqual(testCase.logs, []);
    assert.deepEqual(testCase.requests, []);
  }
});

test("request result categories preserve fallback without reattempting or delaying navigation", async () => {
  for (const [options, expected, attempts] of [
    [{ secret: "" }, "not_configured", 0],
    [{ response: () => new Response(null, { status: 401 }) }, "rejected", 1],
    [{ response: () => new Response(null, { status: 429 }) }, "http_failure", 1],
    [{ response: () => new Response(null, { status: 503 }) }, "http_failure", 1],
    [{ response: () => Response.json({ token: "malformed" }) }, "invalid_response", 1],
    [{ response: () => { throw new DOMException("synthetic", "TimeoutError"); } }, "timeout", 1],
    [{ response: () => { throw new Error("synthetic network error"); } }, "transport_failure", 1],
  ]) {
    const testCase = harness(options);
    const response = await testCase.run();
    assert.equal(response.status, 307);
    assert.ok(!response.headers.get("location").includes(token));
    assert.equal(testCase.requests.length, attempts);
    assert.equal(readObservation(testCase.logs).token_request, expected);
  }
});

for (const phase of ["headers", "body"]) {
  test(`the request deadline expires while waiting for ${phase}`, async () => {
    function interrupted(signal) {
      return new Promise((_, reject) => {
        // A real network request would keep the event loop alive until the deadline.
        const watchdog = setTimeout(() => reject(new Error("deadline did not fire")), 3000);
        signal.addEventListener("abort", () => {
          clearTimeout(watchdog);
          reject(phase === "headers" ? signal.reason : new DOMException("interrupted", "AbortError"));
        }, { once: true });
      });
    }
    const testCase = harness({ response: ({ signal }) => phase === "headers"
      ? interrupted(signal)
      : { ok: true, json: () => interrupted(signal) } });
    const result = await testCase.run();
    assert.equal(result.status, 307);
    assert.equal(result.headers.get("location"), (await harness().run({ consent: "declined" })).headers.get("location"));
    assert.equal(testCase.requests.length, 1);
    assert.equal(readObservation(testCase.logs).token_request, "timeout");
  });
}

test("malformed JSON and a body interrupted independently of the deadline have distinct outcomes", async () => {
  for (const [response, expected] of [
    [() => new Response("{"), "invalid_response"],
    [() => ({ ok: true, json: async () => { throw new DOMException("interrupted", "AbortError"); } }), "transport_failure"],
  ]) {
    const testCase = harness({ response });
    assert.equal((await testCase.run()).status, 307);
    assert.equal(testCase.requests.length, 1);
    assert.equal(readObservation(testCase.logs).token_request, expected);
  }
});

test("failure of the log sink still returns the same token redirect", async () => {
  const testCase = harness({ response: success, logFailure: true });
  const response = await testCase.run();
  assert.equal(response.status, 307);
  assert.match(new URL(response.headers.get("location")).searchParams.get("text"), new RegExp(token));
  assert.equal(testCase.requests.length, 1);
});
