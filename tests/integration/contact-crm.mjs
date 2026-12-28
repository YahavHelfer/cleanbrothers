// Opt in from the website checkout with a local CRM source tree.
// CRM_ROOT=/path/to/crm node --test tests/integration/contact-crm.mjs
import assert from "node:assert/strict";
import { Socket } from "node:net";
import { resolve } from "node:path";
import test from "node:test";
import { makeHarness, syntheticSecret } from "../helpers/contact-lead-harness.mjs";
import { createSourceLoader, plain } from "../helpers/source-module.mjs";

assert.ok(process.env.CRM_ROOT, "Set CRM_ROOT to the local CRM checkout");
const crmRoot = resolve(process.env.CRM_ROOT);
const landing = { path: "/before-occupancy-cleaning", service: { id: "before_occupancy" } };
const campaign = {
  utm_source: "google", utm_medium: "cpc", utm_campaign: "qa-occupancy",
  utm_term: "ניקיון לפני אכלוס", utm_content: "qa-creative", google_ads_campaign_id: "123456",
};
const clicks = { gclid: "qa_GCLID", gbraid: "qa_GBRAID", wbraid: "qa_WBRAID" };

function isolatedCrm(t) {
  // Fail the test even if an application catch block swallows the violation.
  const forbidden = [];
  const block = what => () => { forbidden.push(what); throw Error("Disabled in integration test"); };
  t.mock.method(globalThis, "fetch", block("network"));
  t.mock.method(Socket.prototype, "connect", block("socket"));
  t.after(() => assert.deepEqual(forbidden, []));
  const calls = [], automations = [], events = new Map(), phones = new Set();
  const admin = {
    from(table) {
      if (table === "lead_sources") return {
        select: () => ({ eq(key, value) {
          assert.equal(key, "source_key");
          assert.equal(value, "website");
          return { maybeSingle: () => ({ data: {
            source_name: "Synthetic", source_key: "website", enabled: true, webhook_secret: syntheticSecret,
          } }) };
        } }),
      };
      if (table === "activity_logs") return { insert: () => ({ throwOnError() {} }) };
      if (table === "team_members") return { select: () => ({ eq: () => ({ in: () => ({ data: [] }) }) }) };
      return block("unplanned database operation")();
    },
    async rpc(name, args) {
      assert.equal(name, "create_website_lead_submission");
      calls.push(plain(args));
      const { target_submission_id: id, target_normalized_phone: phone } = args;
      // Match the SQL contract. A replay of a converted submission is still
      // eligible after a lost response. A new attempt for that contact is not.
      const previous = events.get(id);
      if (previous) return { data: [{ ...previous, status: "duplicate_submission", created: false }] };
      const created = !phones.has(phone);
      const row = {
        status: created ? "converted" : "duplicate_contact",
        created, conversion_eligible: created, lead_id: "fixture-lead", event_id: "fixture-" + events.size,
      };
      events.set(id, row);
      phones.add(phone);
      return { data: [row] };
    },
  };
  const mocks = {
    "@/lib/supabase/server": { getSupabaseAdminClient: () => admin },
    "@/lib/automations/dispatcher": { async dispatchAutomationEvent(name, args) {
      automations.push({ name, ...plain(args.metadata) });
    } },
    "@/lib/supabase/push-server": { deliverStoredNotification: block("push") },
  };
  const load = createSourceLoader({ mocks, fetchImpl: block("CRM transport") });
  // Resolve CRM aliases to CRM source, never to similarly named website files.
  for (const lib of ["lead-normalization", "lead-service-inference", "integrations/lead-adapters",
    "marketing-attribution", "website-lead-contract", "lead-attribution-schema"]) {
    mocks["@/lib/" + lib] = load(resolve(crmRoot, "lib", lib + ".ts"));
  }
  const crmPost = load(resolve(crmRoot, "app/api/integrations/leads/[source]/route.ts")).POST;
  return { crmPost, calls, automations };
}

async function send(crm, form, options) {
  const h = makeHarness({ crmPost: crm.crmPost, city: "פתח תקווה", landing, ...options });
  h.capture();
  const submission = form === "brief" ? await h.sendBrief() : await h.submit();
  assert.equal(submission.formStatus, 200);
  assert.equal(submission.delivered.length, 1);
  assert.equal(h.outcomes.length, 1);
  assert.equal(submission.formRequest.analyticsConsentAtSubmit, ["accepted", "analytics"].includes(options.consent));
  assert.equal(Object.hasOwn(h.outcomes[0], "analyticsConsentAtSubmit"), false);
  const id = submission.formRequest.submissionId;
  const rpc = crm.calls.at(-1);
  assert.equal(rpc.target_submission_id, id);
  assert.equal(rpc.target_raw_payload.referenceId, id);
  assert.equal(Object.hasOwn(rpc.target_raw_payload, "analyticsConsentAtSubmit"), false);
  assert.equal(rpc.target_normalized_service, "ניקיון לפני אכלוס");
  assert.equal(rpc.target_normalized_message.startsWith("בקשת מחיר מהאתר"), form === "brief");
  assert.equal(h.outcomes[0].submissionId, id);
  return h;
}

function checkEvents(h, analytics, marketing) {
  const lead = h.outcomes.at(-1);
  const ga = h.google.filter(args => args[1] === "generate_lead");
  const ads = h.google.filter(args => args[1] === "conversion");
  assert.equal(ga.length, Number(analytics));
  assert.equal(ads.length, Number(marketing));
  assert.equal(h.google.length, ga.length + ads.length);
  if (analytics) {
    assert.deepEqual(ga[0].slice(0, 2), ["event", "generate_lead"]);
    assert.match(ga[0][2].send_to, /^G-[A-Z0-9]+$/);
    assert.deepEqual(ga[0][2], { send_to: ga[0][2].send_to, form_name: "contact_form" });
  }
  if (marketing) {
    assert.equal(ads[0][2].transaction_id, lead.submissionId);
    assert.match(ads[0][2].send_to, /^AW-\d+\//);
  }
  assert.deepEqual(h.meta, marketing ? [["track", "Lead", {}, { eventID: lead.eventId }]] : []);
}

for (const form of ["brief", "regular"]) {
  for (const [consent, ga, marketing] of [
    ["accepted", true, true], [undefined, false, false], ["rejected", false, false],
    ["analytics", true, false], ["marketing", false, true],
  ]) {
    test(form + " via actual website and CRM routes, consent " + (consent ?? "absent"), async t => {
      const crm = isolatedCrm(t);
      const fields = { ...campaign, ...clicks };
      const h = await send(crm, form, { consent, fields });
      const full = consent === "accepted";
      assert.equal(crm.calls.length, 1);
      const { target_raw_payload: raw, target_marketing_attribution: marketingData } = crm.calls[0];
      assert.deepEqual(marketingData, full ? { ...fields, landing_page: landing.path } : {});
      assert.equal(raw.consentSnapshot?.source, full ? "website_cookie_banner" : undefined);
      assert.deepEqual(raw.marketingAttribution, full ? marketingData : undefined);
      assert.equal(crm.automations.length, 1);
      assert.equal(crm.automations[0].has_google_ads_id, full);
      assert.equal(crm.automations[0].marketing_source, full ? "google" : null);
      assert.equal(h.outcomes[0].status, "converted");
      checkEvents(h, ga, marketing);
    });
  }

  test(form + " ignores attribution without a server consent cookie", async t => {
    const crm = isolatedCrm(t);
    const h = await send(crm, form, { consent: "accepted", serverConsent: null, fields: clicks });
    assert.equal(h.attribution().gclid, clicks.gclid);
    assert.deepEqual(crm.calls[0].target_marketing_attribution, {});
    assert.equal(crm.calls[0].target_raw_payload.consentSnapshot, undefined);
  });

  test(form + " retries after a lost acknowledgement and suppresses duplicate contacts", async t => {
    const crm = isolatedCrm(t);
    const fields = { google_ads_campaign_id: campaign.google_ads_campaign_id };
    const h = await send(crm, form, { consent: "accepted", fields, loseFirstReply: true, late: true });
    checkEvents(h, false, false);
    await h.retry();
    assert.equal(crm.calls.length, 2);
    const [first, second] = h.outcomes;
    assert.equal(first.status, "converted");
    assert.deepEqual(second, { ...first, status: "duplicate_submission", created: false, duplicate: true });
    assert.equal(second.conversionTransactionId, first.submissionId);
    assert.equal(crm.automations[0].has_google_ads_id, false);
    assert.deepEqual(crm.calls[1].target_marketing_attribution, { ...fields, landing_page: landing.path });
    checkEvents(h, false, true);
    h.ready();
    h.ready();
    checkEvents(h, true, true);

    const other = await send(crm, form, { consent: "accepted", fields });
    assert.equal(other.outcomes[0].status, "duplicate_contact");
    assert.notEqual(other.outcomes[0].submissionId, first.submissionId);
    assert.equal(other.outcomes[0].conversionTransactionId, null);
    assert.equal(crm.automations.length, 1);
    checkEvents(other, false, false);
  });
}

for (const form of ["brief", "regular"]) {
  for (const [consent, ga, marketing] of [["rejected", false, false], ["analytics", true, false], ["marketing", false, true]]) {
    test(form + " cannot expand " + consent + " consent on a retry after response loss", async t => {
      const crm = isolatedCrm(t);
      const h = await send(crm, form, { consent, fields: clicks, loseFirstReply: true });
      h.changeConsent("accepted");
      await h.retry();
      assert.equal(h.outcomes[1].status, "duplicate_submission");
      assert.equal(h.outcomes[1].submissionId, h.outcomes[0].submissionId);
      assert.deepEqual(crm.calls[1].target_marketing_attribution, {});
      checkEvents(h, ga, marketing);
    });
  }

  test(form + " revoking consent before retry suppresses delayed conversion events", async t => {
    const crm = isolatedCrm(t);
    const h = await send(crm, form, { consent: "accepted", fields: clicks, loseFirstReply: true });
    h.changeConsent("rejected");
    await h.retry();
    assert.equal(h.outcomes[1].status, "duplicate_submission");
    assert.deepEqual(crm.calls[1].target_marketing_attribution, {});
    checkEvents(h, false, false);
  });
}

for (const [field, edit, status] of [
  ["phone", {phone:"0500000001"}, "converted"],
  ["brief", {code:"0003110!11010"}, "duplicate_contact"],
]) {
  test("correcting " + field + " after a lost acknowledgement reaches the CRM on its own ID", async t => {
    const crm = isolatedCrm(t);
    const h = await send(crm, "brief", { consent: "accepted", fields: clicks, loseFirstReply: true });
    await Promise.all([h.retry(edit), h.retry()]);
    assert.equal(crm.calls.length, 2);
    const [original, changed] = crm.calls;
    assert.notEqual(changed.target_submission_id, original.target_submission_id);
    if (field === "phone") assert.notEqual(changed.target_normalized_phone, original.target_normalized_phone);
    else assert.notEqual(changed.target_normalized_message, original.target_normalized_message);
    assert.equal(h.outcomes[1].status, status);
    assert.equal(crm.automations.length, status === "converted" ? 2 : 1);
    checkEvents(h, status === "converted", status === "converted");
  });
}
