import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/components/LocalServicePage.tsx', import.meta.url), 'utf8');
test('legacy renovation routes use the service price, lead form and canonical WhatsApp key', () => {
  assert.match(source, /formatPropertyStartingPrice\("after_renovation"\)/);
  assert.doesNotMatch(source, /formatPropertyStartingPrice\("before_occupancy"\)/);
  assert.match(source, /data-whatsapp-service=\{p.topic==="property"\?"after-renovation-cleaning":s.path\}/);
  assert.match(source, /href="#contact-form"/);
  assert.equal(source.match(/id="contact-form"/g)?.length, 1);
  assert.match(source, /p.topic==="property"&&\(\s*<section id="contact-form"[\s\S]*<ContactForm initialService="after_renovation" propertyEstimateEnabled review=\{isSiteReview\(\)\}/);
});