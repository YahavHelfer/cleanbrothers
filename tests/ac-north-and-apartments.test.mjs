import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createSourceLoader } from "./helpers/source-module.mjs";

for(const review of [true,false]) {
  const load = createSourceLoader({env:{ VERCEL_ENV:review?"preview":"production", AC_NORTH_REVIEW:"1" }});
  for(const [slug,word] of [["cassette-air-conditioner-cleaning","קסטה"],["business-ac-cleaning","לעסק"]]) {
    test(slug+" has dedicated content, contacts, canonical and structured data, review="+review,()=>{
      const page=load("src/app/(site)/"+slug+"/page.tsx");
      const html=renderToStaticMarkup(page.default());
      const url="https://www.cleanbrothers.co.il/"+slug;
      assert.equal(page.metadata.alternates.canonical,url);
      assert.equal((html.match(/<h1\b/g)||[]).length,1);
      assert.ok(html.includes(word));
      const schemas=[...html.matchAll(/type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
      assert.equal(schemas.find(s=>s["@type"]==="Service").url,url);
      assert.equal(schemas.find(s=>s["@type"]==="BreadcrumbList").itemListElement.at(-1).item,url);
      assert.ok(html.includes("<form"));
      assert.ok(html.includes("ניקוי מזגנים"));
      assert.equal(html.includes("https://wa.me/"),!review);
      assert.equal(html.includes("tel:"),!review);
      if(!review) {
        assert.ok(decodeURIComponent(html).includes(word));
        assert.ok(html.includes('data-whatsapp-service="'+slug+'"'));
        const wa=load("src/lib/whatsapp-messages.ts");
        assert.equal(wa.resolveWhatsAppService("/"+slug),slug);
        assert.ok(wa.getWhatsAppNavigationMessage(slug).includes(word));
        assert.equal(load("src/lib/contact-funnel-service.ts").contactFunnelService(slug),"air-conditioner-cleaning");
      }
      assert.doesNotMatch(html,/299 ₪|399 ₪/);
    });
  }
  test("AC and apartment geography, public paths and calculator without price table, review="+review,()=>{
    const areas=load("src/config/service-areas.ts");
    for (const city of ["קיסריה","חדרה","חריש","פרדס חנה־כרכור","אור עקיבא"]) {
      assert.ok(areas.wallMountedAcServiceAreas.includes(city));
      assert.ok(areas.propertyServiceAreas.includes(city));
      assert.ok(!areas.publicServiceAreas.includes(city));
      assert.ok(!areas.sofaServiceAreas.includes(city));
    }
    const route=load("src/app/(site)/air-conditioner-cleaning/[city]/page.tsx");
    assert.equal(route.generateStaticParams().length,23);
    const {PropertyCleaningPricing}=load("src/components/PropertyCleaningPricing.tsx");
    for(const pageService of load("src/content/property-cleaning-services.ts").propertyCleaningServices) {
      const html=renderToStaticMarkup(PropertyCleaningPricing({pageService,review}));
      assert.ok(html.includes("property-calculator-title"));
      assert.ok(html.includes("46 מ״ר"));
      assert.doesNotMatch(html,/<table/);
    }
  });
}
