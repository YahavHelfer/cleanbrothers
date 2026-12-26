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
  t.mock.timers.enable({apis:['setTimeout']});
  const f=fixture();f.submit();for(const ms of [250,750,2000,5000])t.mock.timers.tick(ms);
  assert.ok(f.status.includes('ga4-unavailable'));assert.deepEqual(f.seen,['ads','meta']);
});