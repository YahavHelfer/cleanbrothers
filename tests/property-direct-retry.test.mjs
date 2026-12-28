import assert from "node:assert/strict";
import test from "node:test";
import { makeHarness } from "./helpers/contact-lead-harness.mjs";

const video = (name = "qa.mp4", modified = 101) =>
  new File(["demo"], name, { type: "video/mp4", lastModified: modified });

// A converted write is committed before we lose the first acknowledgement.
// A new ID for the same phone is a contact duplicate, never another conversion.
async function lostReply(initial = {}, consent = "accepted") {
  const events = new Map(), phones = new Set();
  const h = makeHarness({
    direct: true, city: "QA", slug: "test", fields: { gclid: "qa_click" },
    consent, loseFirstReply: true,
    async crmPost(request) {
      const { referenceId: id, phone } = await request.json();
      const previous = events.get(id);
      const eligible = previous?.conversionEligible ?? !phones.has(phone);
      const created = !previous && eligible;
      const row = {
        status: previous ? "duplicate_submission" : created ? "converted" : "duplicate_contact",
        conversionEligible: eligible, conversionTransactionId: eligible ? id : null,
        submissionId: id, leadId: "qa-lead", eventId: previous?.eventId ?? "qa-event-" + events.size,
        created, duplicate: !created,
      };
      events.set(id, row);
      phones.add(phone);
      return Response.json(row);
    },
  });
  h.capture();
  const { delivered } = await h.sendBrief(initial);
  assert.equal(delivered.length, 1);
  assert.equal(h.outcomes[0].status, "converted");
  assert.deepEqual([h.google, h.meta], [[], []]);
  return { h, delivered };
}

function checkDispatch(h, analytics, marketing) {
  assert.equal(h.google.filter(a => a[1] === "generate_lead").length, Number(analytics));
  const ads = h.google.filter(a => a[1] === "conversion");
  assert.deepEqual(ads.map(a => a[2].transaction_id), marketing ? [h.outcomes[1].submissionId] : []);
  assert.equal(h.meta.length, Number(marketing));
}

for (const [name, initial, edits, changedPhone = false] of [
  ["corrected phone", {}, { phone: "0500000001" }, true],
  ["name", {}, { full_name: "Synthetic Edit" }],
  ["city", {}, { city: "QA 2" }],
  ["service", {}, { service: "after_renovation" }],
  ["quote answers", {}, { code: "0003110!11010" }],
  ["attach clip", {}, { clip: video() }],
  ["remove clip", { clip: video() }, { clip: null }],
  ["replace clip", { clip: video() }, { clip: video("test.mp4") }],
  ["replace clip in place", { clip: video() }, { clip: video("qa.mp4", 102) }],
]) {
  test("brief after lost acknowledgement uses a fresh submission for " + name, async () => {
    const { h, delivered } = await lostReply(initial);
    await Promise.all([h.retry(edits), h.retry()]);
    assert.equal(delivered.length, 2);
    assert.notEqual(delivered[0].referenceId, delivered[1].referenceId);
    assert.equal(h.outcomes[1].status, changedPhone ? "converted" : "duplicate_contact");
    checkDispatch(h, changedPhone, changedPhone);
  });
}

for (const [name, initial, edits] of [
  ["same request", {}, {}],
  ["cosmetic formatting", {}, { phone: "+972-50-000-0000", city: " QA " }],
  ["same clip in a new file wrapper", { clip: video() }, { clip: video() }],
]) {
  test("brief retains the same submission on retry with " + name, async () => {
    const { h, delivered } = await lostReply(initial);
    await Promise.all([h.retry(edits), h.retry()]);
    await h.retry();
    assert.equal(delivered.length, 2);
    assert.equal(delivered[0].referenceId, delivered[1].referenceId);
    assert.equal(h.outcomes[1].status, "duplicate_submission");
    checkDispatch(h, true, true);
  });
}

for (const [from, to] of [["rejected","accepted"],["accepted","rejected"]]) {
  test("brief retry retains only the intersection of consent from " + from + " to " + to, async () => {
    const { h, delivered } = await lostReply({}, from);
    h.changeConsent(to);
    await h.retry();
    assert.equal(delivered[0].referenceId, delivered[1].referenceId);
    assert.equal(delivered[1].marketingAttribution, undefined);
    checkDispatch(h, false, false);
  });
}
