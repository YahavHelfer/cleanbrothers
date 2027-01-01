import assert from "node:assert/strict";
import { createSourceLoader, elementTree, plain } from "./source-module.mjs";

const origin = "https://local-ac-preview.invalid";
const syntheticCrm = "https://synthetic-crm.invalid/api/integrations/leads/website";
export const syntheticSecret = "fixture-only-secret";

function storage() {
  const values = new Map();
  return {
    setItem(key, value) { values.set(key, value); },
    getItem(key) { return values.get(key) ?? null; },
  };
}

// Optional integration mode injects only a local CRM transport, leaving
// the actual analytics adapters wired to in-memory gtag and fbq sinks.
export function makeHarness({
  city, slug, consent, fields, landing, direct = false, blocked = false,
  wallAc = false, wallQuantity = null,
  storageError = false, late = false, siteReview = false,
  crmPost, loseFirstReply = false, serverConsent = consent, cookiesBlocked = false,
}) {
  const google = [], meta = [], outcomes = [];
  let retry;
  const path = wallAc ? "/air-conditioner-cleaning" : landing?.path ?? `/air-conditioner-cleaning/${slug}`;
  const location = new URL(`${origin}${path}?${new URLSearchParams(fields)}`);
  const jar = new Map();
  const document = {
    referrer: "",
    get cookie() { if (cookiesBlocked) throw Error("storage blocked"); return [...jar].map(([key, value]) => `${key}=${value}`).join("; "); },
    set cookie(value) {
      if (cookiesBlocked) throw Error("storage blocked");
      const [pair, ...options] = value.split("; ");
      const equals = pair.indexOf("=");
      const name = pair.slice(0, equals);
      if (options.includes("Max-Age=0")) jar.delete(name);
      else jar.set(name, pair.slice(equals + 1));
    },
  };
  const session = storage();
  const timers = [];
  const storageListeners = new Set();
  const window = {
    fbq(...args) { meta.push(plain(args)); },
    __cleanBrothersGAConfigured: !blocked && !late,
    location,
    gtag: blocked ? undefined : (...args) => {
      reported.push(args[1]);
      google.push(plain(args));
    },
    get sessionStorage() { if (storageError) throw Error("blocked"); return session; },
    localStorage: storage(),
    addEventListener(type, fn) { if (type === "storage") storageListeners.add(fn); },
    removeEventListener(type, fn) { if (type === "storage") storageListeners.delete(fn); },
  };
  if (consent != null) window.localStorage.setItem("cleanbrothers-cookie-consent", consent);

  const delivered = [];
  const reported = [];
  const loadServer = createSourceLoader({
    env: {
      CRM_LEAD_ENDPOINT: syntheticCrm,
      CRM_WEBHOOK_SECRET: syntheticSecret,
      SITE_REVIEW_MODE: siteReview ? "1" : "0",
    },
    async fetchImpl(url, init) {
      assert.equal(url, syntheticCrm);
      assert.equal(init.method, "POST");
      assert.equal(init.headers["x-webhook-secret"], syntheticSecret);
      const lead = JSON.parse(init.body);
      delivered.push(lead);
      if (crmPost) return crmPost(new Request(url, init), { params: Promise.resolve({ source: "website" }) });
      return Response.json({
        status: "converted",
        leadId: "synthetic-lead",
        eventId: "synthetic-event",
        duplicate: false,
        created: true,
        conversionEligible: true,
        submissionId: lead.referenceId,
        conversionTransactionId: lead.referenceId,
      });
    },
  });
  const handler = loadServer("src/app/api/contact-lead/route.ts").POST;
  const states = [];
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  let formRequest;
  let formStatus;
  // The isolated form is called outside a React provider. Only wall-AC fixtures
  // supply a selection. Other forms must see the real default, including null.
  const wallContext = { count: wallQuantity };
  const loadBrowser = createSourceLoader({
    browser: { window, document, setTimeout: fn => timers.push(fn), FormData: class { constructor(target) { return target; } } },
    mocks: {
      "next/navigation": { usePathname: () => location.pathname },
      react: {
        createContext: defaultValue => ({ defaultValue }),
        useContext: context => wallAc ? wallContext : context.defaultValue,
        useEffect: effect => effect(),
        useState(initial) {
          const index = stateIndex++;
          if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
          return [states[index], value => {
            states[index] = typeof value === "function" ? value(states[index]) : value;
          }];
        },
        useRef(initial) {
          const index = refIndex++;
          refs[index] ??= { current: initial };
          return refs[index];
        },
      },
      ...(crmPost ? {} : {
        "@/lib/google-ads": { reportGoogleAdsLeadConversion: () => reported.push("ads") },
        ...(direct ? {} : { "@/lib/google-analytics": { trackGoogleAnalyticsEvent: () => reported.push("analytics") } }),
        "@/lib/meta-pixel": { trackMetaPixelEvent: () => reported.push("meta") },
      }),
    },
    async fetchImpl(url, init) {
      if (url === "/api/contact-stages") return new Response(null, { status: 204 });
      assert.equal(url, "/api/contact-lead");
      formRequest = JSON.parse(init.body);
      const request = Object.assign(new Request(origin + url, { ...init, headers: { ...init.headers, origin } }), {
        nextUrl: new URL(origin + url),
        cookies: { get: name => name === "cb_analytics_consent" && !cookiesBlocked && serverConsent != null ? { value: serverConsent } : undefined },
      });
      const response = await handler(request);
      formStatus = response.status;
      if (crmPost) {
        outcomes.push(await response.clone().json());
        if (loseFirstReply && outcomes.length === 1) throw Error("Simulated loss after the CRM response");
      }
      return response;
    },
  });

  function renderForm() {
    stateIndex = 0;
    refIndex = 0;
    return loadBrowser("src/components/ContactForm.tsx").ContactForm({ wallAc, initialService: landing?.service.id ?? "ניקוי מזגנים", propertyEstimateEnabled: !!landing });
  }

  async function submit() {
    const nodes = elementTree(renderForm());
    for (const [id, value] of Object.entries({ fullName: "Synthetic QA", phone: "0500000000", city })) {
      const input = nodes.find(node => node.props.id === id);
      assert.ok(input, id);
      input.props.onChange({ target: { value } });
    }
    retry = () => renderForm().props.onSubmit({ preventDefault() {} });
    await retry();
    assert.match(formRequest.message, new RegExp(path));
    return { formRequest, formStatus, delivered, reported };
  }

  return {
    google, meta, outcomes,
    retry: edits => retry(edits),
    changeConsent(value) {
      const key = "cleanbrothers-cookie-consent";
      window.localStorage.setItem(key, value);
      serverConsent = value;
      for (const listener of storageListeners) listener({ key, newValue: value });
      // Consent updates are outside the conversion-event assertions.
      for (let i = google.length - 1; i >= 0; i--) if (google[i][0] === "consent") google.splice(i, 1);
    },
    ready() { window.__cleanBrothersGAConfigured = true; for (const fn of timers.splice(0)) fn(); },
    async sendBrief(initial = {}) {
      const component = loadBrowser("src/components/PropertyDirect.tsx").default;
      let saves = 0;
      const values = {service:"before_occupancy",code:"0003110!21010",full_name:"Synthetic QA",phone:"0500000000",city,...initial};
      retry = (edits = {}) => {
        Object.assign(values, edits);
        const {service, code, ...inputs} = values;
        stateIndex = refIndex = 0;
        const view = component({service, code, onSaved:()=>saves++});
        const form = elementTree(view).find(n => n.type === "form");
        return form?.props.onSubmit({currentTarget:new Map(Object.entries(inputs)), preventDefault() {}});
      };
      await Promise.all([retry(), retry()]);
      return {formStatus, formRequest, delivered, reported, saves};
    },
    capture() { loadBrowser("src/components/MarketingAttributionTracker.tsx").MarketingAttributionTracker(); },
    attribution: () => plain(loadBrowser("src/lib/marketing-attribution.ts").getStoredMarketingAttribution()),
    submit,
    path,
    location,
  };
}
