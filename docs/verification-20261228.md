# Pre-release verification · 28 December 2026

The site changes are based on a4d64cc. No price or ad configuration changes.
The CRM counterpart is YahavHelfer/cleanbrothers-crm PR 44.

## Reproduce with Node 24 and full git history

* Run npm test and npx --no-install tsc --noEmit. The public equivalence test depends on historical objects from the full clone. It pins old reference digests, the approved price and media changes, and checks the rest of HTML and metadata for equality.
* Set CRM_ROOT to the absolute path of the CRM checkout. Run node --test tests/integration/contact-crm.mjs. The suite runs both lead forms and both route handlers with synthetic RPC data. Analytics and advertising calls terminate at local test doubles. Observe the event after success, test replay, check the original transaction ID and consent. A local invocation cannot establish GA4 receipt in production.
* Run node --test tests/city-routes-render.test.mjs. Review pages should stay out of search indexes. The canonical URLs use production paths, including post-renovation-cleaning for municipal addresses. Check business phone and WhatsApp destinations without submitting or clicking them.
* Follow tests/booking/README.md in the CRM project for the isolated booking suite. Never point the test runner to a live database.

## Release and recovery

Verify both application versions. Deploy the backwards-compatible CRM handling of timeouts before site receipt recovery. Keep the CRM booking link SQL separately controlled, with its own approval, audit and stop switch. No test leads or orders in production.
If pricing, consent, links, submissions, receipts or calendar integrity regress, return to the last verified production deployment for the affected project, verify the domain and record the deployment. Do not replay a conversion, notification or order. Check the next eligible natural form by its original Israel date after GA4 processing.
