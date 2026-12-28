import assert from "node:assert/strict";
import test from "node:test";
import { createSourceLoader } from "./helpers/source-module.mjs";

const origin = "https://site.invalid";
const business = "business-ac-cleaning";
const ac = "air-conditioner-cleaning";

function fixture({ consent = "accepted", serverConsent = consent, environment = "production", foreign = false } = {}) {
  const reports = [], clientRequests = [], pending = [];
  const server = createSourceLoader({
    env: { VERCEL_ENV: environment, CRM_WEBHOOK_SECRET: "test-only" },
    mocks: { "next/server": { after: callback => pending.push(callback()) } },
    fetchImpl: async (url, options) => {
      reports.push({path: new URL(url).pathname, body: JSON.parse(options.body)});
      return new Response(null,{status:204});
    },
  });
  const { POST } = server("src/app/api/contact-stages/route.ts");
  function submit(path) {
    const nextUrl = new URL(path,origin);
    const cookies = {
      cb_analytics_consent:serverConsent,
      cb_current_click:encodeURIComponent(JSON.stringify({gclid:"qa_click",landing_page:"/"+business})),
    };
    const response = POST({
      headers:new Headers({origin: foreign ? "https://foreign.invalid" : origin}), nextUrl,
      cookies:{get: key => ({value:cookies[key]})},
    });
    assert.equal(response.status,204);
    return response;
  }
  const client = createSourceLoader({
    mocks:{
      "@/lib/consent":{getStoredConsent:()=>consent,subscribeToConsentChanges:()=>()=>{}},
      "next/navigation":{usePathname:()=>"/"+business},
      react:{useEffect: fn=>fn(),useRef: current=>({current})},
    },
    fetchImpl: async path => {
      clientRequests.push(path);
      return submit(path);
    },
  });
  const { default: view, recordStage }=client("src/components/SiteFunnel.tsx");
  return { view, recordStage, submit, reports, clientRequests, pending };
}

test("business AC uses the existing AC stage counters without creating a lead or a separate service", async () => {
  const f = fixture();
  f.view();
  f.recordStage(business,"wa_click");
  await Promise.all(f.pending);
  assert.equal(f.clientRequests.length,2);
  assert.deepEqual(f.reports,["page_view","wa_click"].map(stage=>({
    path:"/api/integrations/contact-stages",body:{service:ac,channel:"site",stages:[stage]},
  })));
});

test("a business landing attribution cookie maps only to the aggregate AC counter", async () => {
  const f = fixture();
  f.submit("/api/contact-stages");
  await Promise.all(f.pending);
  assert.deepEqual(f.reports,[{path:"/api/integrations/contact-stages",
    body:{service:ac,channel:"site",stages:["parameters_after_consent"]}}]);
});

test("the stage route keeps distinct services and rejects unsupported categories and events", async () => {
  const f=fixture();
  for(const service of [business,ac,"mini-central-air-conditioner-cleaning","before-occupancy-cleaning","unknown",business+"/other"]) {
    f.submit("/api/contact-stages?stage=page_view&service="+service);
  }
  f.submit("/api/contact-stages?stage=generate_lead&service="+business);
  await Promise.all(f.pending);
  assert.deepEqual(f.reports.map(r=>r.body.service),[ac,ac,"mini-central-air-conditioner-cleaning","before-occupancy-cleaning"]);
  assert.ok(f.reports.every(r=>r.body.stages[0]==="page_view"));
});

test("business counters require full consent and a same-origin production request", async () => {
  for (const options of [{consent:"rejected"},{consent:"marketing"},{consent:"analytics"},{consent:"unknown"},
    {serverConsent:"rejected"},{environment:"preview"},{foreign:true}]) {
    const f=fixture(options);
    f.view();
    f.recordStage(business,"wa_click");
    if (options.consent) assert.deepEqual(f.clientRequests,[]);
    f.submit("/api/contact-stages?stage=page_view&service="+business);
    await Promise.all(f.pending);
    assert.deepEqual(f.reports,[]);
  }
});
