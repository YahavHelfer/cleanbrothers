import assert from "node:assert/strict";
import { test } from "node:test";
import { createSourceLoader } from "./helpers/source-module.mjs";
import { makeHarness } from "./helpers/contact-lead-harness.mjs";

const utm = {
  utm_source: "google",
  utm_medium: "cpc",
  utm_campaign: "qa-local-ac",
  utm_content: "qa-creative",
  utm_term: "ניקוי מזגן",
};

for (const [slug, city, ids] of [
  ["petah-tikva", "פתח תקווה", { gclid: "qa_GCLID", gbraid: "qa_GBRAID", wbraid: "qa_WBRAID" }],
  ["rosh-haayin", "ראש העין", { gclid: "qa_GCLID" }],
  ["herzliya", "הרצליה", { gbraid: "qa_GBRAID" }],
  ["tel-aviv", "תל אביב", { wbraid: "qa_WBRAID" }],
]) {
  test(`${slug}: tracker, form and real handler deliver exact attribution to an isolated CRM fixture`, async () => {
    const fields = { ...utm, ...ids, google_ads_campaign_id: "123456" };
    const harness = makeHarness({ slug, city, fields, consent: "accepted" });
    harness.capture();
    const expected = { ...fields, landing_page: harness.path };
    assert.deepEqual(harness.attribution(), expected);

    harness.location.search = "?utm_source=overwritten";
    harness.capture();
    assert.deepEqual(harness.attribution(), expected);

    const { delivered, formRequest, formStatus, reported } = await harness.submit();
    assert.equal(formStatus, 200);
    assert.equal(delivered.length, 1);
    assert.equal(delivered[0].referenceId, formRequest.submissionId);
    assert.equal(delivered[0].city, city);
    assert.deepEqual(delivered[0].marketingAttribution, expected);
    assert.deepEqual(reported.sort(), ["ads", "analytics", "meta"]);
  });
}

for (const consent of ["rejected", "analytics", "marketing"]) {
  test(`consent ${consent}: the isolated CRM receives the form without marketing attribution`, async () => {
    const harness = makeHarness({
      slug: "petah-tikva", city: "פתח תקווה", fields: { ...utm, gclid: "qa_GCLID" }, consent,
    });
    harness.capture();
    assert.deepEqual(harness.attribution(), {});
    const { delivered, formStatus } = await harness.submit();
    assert.equal(formStatus, 200);
    assert.equal(delivered.length, 1);
    assert.equal(delivered[0].marketingAttribution, undefined);
  });
}

test("review server rejects even a populated synthetic attribution payload before the CRM transport", async () => {
  const harness = makeHarness({
    slug: "petah-tikva", city: "פתח תקווה", fields: { ...utm, gclid: "qa_GCLID" },
    consent: "accepted", siteReview: true,
  });
  harness.capture();
  const { formRequest, formStatus, delivered, reported } = await harness.submit();
  assert.equal(formRequest.marketingAttribution.gclid, "qa_GCLID");
  assert.equal(formStatus, 403);
  assert.deepEqual(delivered, []);
  assert.deepEqual(reported, []);
});

const { apartmentCities } = createSourceLoader()("src/content/apartment-cities.ts");
for (const landing of apartmentCities) {
  for (const consent of ["accepted", "rejected"]) {
    test(landing.path + " isolated lead " + consent, async () => {
      const fields = { ...utm, gclid: "qa_GCLID" };
      const h = makeHarness({ landing, city: landing.city, fields, consent });
      h.capture();
      const { delivered, formRequest, formStatus, reported } = await h.submit();
      assert.equal(formStatus, 200);
      assert.equal(delivered.length, 1);
      assert.equal(formRequest.service, landing.service.id);
      assert.equal(delivered[0].city, landing.city);
      assert.equal(delivered[0].referenceId, formRequest.submissionId);
      if (consent === "accepted") {
        assert.deepEqual(delivered[0].marketingAttribution, { ...fields, landing_page: landing.path });
        assert.deepEqual(reported.sort(), ["ads", "analytics", "meta"]);
      } else {
        assert.ok(!delivered[0].marketingAttribution);
      }
    });
  }
}

for (const [consent, blocked, expected] of [
  ["accepted",false,1], ["analytics",false,1], ["rejected",false,0],
  ["unknown",false,0], ["marketing",false,0], ["accepted",true,0],
]) {
  test(`occupancy brief: double click, ${consent}, GA blocked=${blocked}`, async () => {
    const path = "/before-occupancy-cleaning";
    const fields = {google_ads_campaign_id:"24316104947"};
    const h = makeHarness({landing:{path},city:"פתח תקווה",consent,blocked,fields,direct:true});
    h.capture();
    const {formStatus,formRequest,delivered,reported,saves} = await h.sendBrief();
    assert.equal(formStatus,200);
    assert.equal(delivered.length,1);
    assert.equal(delivered[0].referenceId,formRequest.submissionId);
    assert.equal(saves,1);
    assert.equal(reported.filter(x=>x==="generate_lead").length,expected);
    if (consent==="accepted") assert.deepEqual(delivered[0].marketingAttribution,{...fields,landing_page:path});
    else assert.ok(!delivered[0].marketingAttribution);
  });
}

for (const direct of [true,false]) {
  test('wait for GA configuration, not just its stub, without replay: '+direct, async () => {
    const h=makeHarness({direct,late:true,consent:'accepted',fields:{gclid:'qa_click'},city:'QA',slug:'test'});
    const {reported,delivered}=await (direct?h.sendBrief():h.submit());
    const name=direct?'generate_lead':'analytics';
    assert.equal(reported.includes(name),false);
    h.ready(); h.ready();
    assert.equal(reported.filter(v=>v===name).length,1);
    assert.equal(reported.filter(v=>v==='ads').length,1);
    assert.equal(delivered.length,1);
  });
}
test('blocked sessionStorage does not suppress an eligible brief event',async()=>{
  const h=makeHarness({storageError:true,direct:true,consent:'accepted',fields:{},slug:'test',city:'QA'});
  const {reported,saves,delivered}=await h.sendBrief();
  assert.deepEqual([reported.filter(x=>x==='generate_lead').length,saves,delivered.length],[1,1,1]);
});
test('denying consent prevents every provider for a brief, even with loaded scripts', async()=>{
  const h=makeHarness({direct:true,consent:'rejected',fields:{},slug:'test',city:'QA'});
  const {reported}=await h.sendBrief();
  assert.deepEqual(reported,[]);
});

test("wall AC selection survives the website handler, independently of consent and attribution", async () => {
  for (const wallQuantity of [null, 2, 3, 4, 5, 6, 7, 8]) {
    for (const consent of ["accepted", "rejected"]) {
      const h = makeHarness({
        wallAc: true, wallQuantity, city: "פתח תקווה", fields: utm, consent,
      });
      h.capture();
      const { delivered, formRequest, formStatus } = await h.submit();
      assert.equal(formStatus, 200);
      assert.equal(delivered.length, 1);
      const label = "כמות מזגנים עיליים באותו ביקור: ";
      for (const record of [formRequest, delivered[0]]) {
        const lines = record.message.split("\n").filter(line => line.startsWith(label));
        assert.deepEqual(lines, wallQuantity === null ? [] : [label + wallQuantity]);
      }
      assert.deepEqual(delivered[0].marketingAttribution, consent === "accepted"
        ? { ...utm, landing_page: "/air-conditioner-cleaning" } : undefined);
    }
  }
});
