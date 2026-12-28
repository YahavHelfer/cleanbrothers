import assert from 'node:assert/strict';
import test from 'node:test';
import { reportEligibleContactLeadEvents } from '../src/lib/contact-lead-submission.ts';

function fixture() {
  let ready = false, consent = true, claimed = false;
  const seen = [], status = [];
  const outcome = {conversionEligible:true,conversionTransactionId:"test-only",eventId:"test-only"};
  const submit = (options = {}) => reportEligibleContactLeadEvents({
    outcome, alreadyReported:claimed, phone:"", reporters:{
      analyticsConsent:()=>consent, analyticsReady:()=>ready, marketingConsent:()=>consent,
      reportGoogleAds(){seen.push("ads")},reportMeta(){seen.push("meta")},
      reportGoogleAnalytics(){seen.push("ga4");return true},
      observe(provider,state){status.push(provider+"-"+state)},markReported(){claimed=true}, ...options
    }});
  return {submit, seen, status, enable(){ready=true},deny(){consent=false}};
}
test('late tag queues GA once without replaying other providers', t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture();
  f.submit();f.submit();f.enable();t.mock.timers.tick(250);f.submit();
  assert.deepEqual(f.seen,['ads','meta','ga4']);
  assert.deepEqual(f.status,['ads-invoked','ga4-waiting','meta-invoked','ga4-queued']);
});
test('missing consent and revocation before tag readiness both suppress GA', t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const a=fixture();a.deny();a.submit();assert.deepEqual(a.seen,[]);
  const b=fixture();b.submit();b.deny();b.enable();t.mock.timers.tick(250);
  assert.deepEqual(b.seen,['ads','meta']);assert.ok(b.status.includes('ga4-consent_unavailable'));
});
test('a false provider result is not marked queued, and cannot replay paid events',()=>{
  const f=fixture(); f.enable(); f.submit({reportGoogleAnalytics:()=>false});f.submit();
  assert.ok(f.status.includes('ga4-failed'));assert.deepEqual(f.seen,['ads','meta']);
});
test('a missing script times out without a synthetic conversion',t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const f=fixture();f.submit();for(const ms of [250,750,2000,5000])t.mock.timers.tick(ms);
  assert.ok(!f.status.includes('ga4-unavailable'));
  t.mock.timers.tick(2000);
  assert.ok(f.status.includes('ga4-unavailable'));assert.deepEqual(f.seen,['ads','meta']);
});
test("GA configuration between the 3s and 8s polls releases a pending event immediately and exactly once", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const original = globalThis.window;
  const browser = new EventTarget();
  globalThis.window = browser;
  try {
    const f = fixture();
    f.submit();
    for (const ms of [250, 750, 2000]) t.mock.timers.tick(ms);
    assert.deepEqual(f.seen, ["ads", "meta"]);
    browser.dispatchEvent(new Event("cb:ga-ready"));
    assert.deepEqual(f.seen, ["ads", "meta"], "the signal alone must not bypass readiness");
    f.enable();
    browser.dispatchEvent(new Event("cb:ga-ready"));
    assert.deepEqual(f.seen, ["ads", "meta", "ga4"]);
    browser.dispatchEvent(new Event("cb:ga-ready"));
    t.mock.timers.tick(5000);
    f.submit();
    assert.deepEqual(f.seen, ["ads", "meta", "ga4"]);
    assert.deepEqual(f.status, ["ads-invoked", "ga4-waiting", "meta-invoked", "ga4-queued"]);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

function delayedFixture(t) {
  t.mock.timers.enable({apis:["setTimeout","Date"],now:100000});
  const original = globalThis.window;
  const browser = new EventTarget();
  globalThis.window = browser;
  t.after(() => {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  });
  const f = fixture();
  f.submit();
  for (const ms of [250, 750, 2000, 5000]) t.mock.timers.tick(ms);
  return {...f, signal: () => browser.dispatchEvent(new Event("cb:ga-ready"))};
}

test("GA at 9.6s still releases one pending lead, without replaying Ads or Meta", t => {
  const f=delayedFixture(t);
  t.mock.timers.tick(1600);
  f.enable(); f.signal(); f.signal(); f.submit();
  t.mock.timers.tick(1000);
  assert.deepEqual(f.seen,["ads","meta","ga4"]);
  assert.deepEqual(f.status,["ads-invoked","ga4-waiting","meta-invoked","ga4-queued"]);
});

test("the deadline poll can confirm readiness even without a tag event",t=>{
  const f=delayedFixture(t);
  t.mock.timers.tick(1999);
  f.enable();
  assert.deepEqual(f.seen,["ads","meta"]);
  t.mock.timers.tick(1);
  f.signal();
  assert.deepEqual(f.seen,["ads","meta","ga4"]);
});

test("consent withdrawn between the 8s poll and the deadline prevents dispatch", t => {
  const f=delayedFixture(t);
  f.deny(); f.enable(); f.signal();
  t.mock.timers.tick(2100);
  assert.deepEqual(f.seen,["ads","meta"]);
  assert.deepEqual(f.status.slice(3),["ga4-consent_unavailable"]);
});

test("a delayed timer cannot authorize a GA signal beyond the original 10s deadline", t => {
  const f=delayedFixture(t);
  t.mock.timers.setTime(110001);
  f.enable(); f.signal();
  t.mock.timers.tick(1);
  assert.deepEqual(f.seen,["ads","meta"]);
  assert.deepEqual(f.status.slice(3),["ga4-unavailable"]);
});
