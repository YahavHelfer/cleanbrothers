import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const view = readFileSync(new URL("../src/components/ServiceLandingView.tsx",import.meta.url),"utf8");
const copy = readFileSync(new URL("../src/data/propertyCleaningCopy.ts",import.meta.url),"utf8");

test("ad destinations distinguish moving, renovation and new-build cleaning",()=>{
  assert.match(view,/before_occupancy:.*ניקיון דירה לפני מעבר/);
  assert.match(view,/after_renovation:.*אבק בנייה.*צבע ורובה/);
  assert.match(view,/contractor_apartment:.*ניקיון אחרי בנייה/);
  assert.match(copy,/כמה אנשי צוות מגיעים/);
  assert.match(copy,/חברת ניקיון אחרי שיפוץ/);
});

test("contractor visitors can switch to a used home without altering pricing or the form",()=>{
  assert.match(view,/dedicatedPropertyService\.id === "contractor_apartment" && \(\s*<NavLink [^>]*href="\/before-occupancy-cleaning"/);
  assert.match(view,/formatPropertyStartingPrice\(dedicatedPropertyService\.id\)/);
  assert.match(view,/href="#property-brief"/);
  assert.match(view,/href="#property-pricing"/);
});

test("all three apartment pages size a single hero for mobile and tablet and defer the comparison", async () => {
  const { createSourceLoader } = await import("./helpers/source-module.mjs");
  const { renderToReadableStream } = await import("react-dom/server");
  const load = createSourceLoader({ env: { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" } });
  for (const service of ["before-occupancy-cleaning", "after-renovation-cleaning", "contractor-apartment-cleaning"]) {
    const page = await load("src/app/(site)/" + service + "/page.tsx").default();
    const html = await new Response(await renderToReadableStream(page)).text();
    const preloads = html.match(/<link [^>]*rel="preload" as="image"[^>]*>/g);
    assert.equal(preloads?.length, 1, service);
    const size = html.match(/<img [^>]* sizes="([^"]+)"/)?.[1];
    assert.ok(size && preloads[0].includes('imageSizes="' + size + '"'), service);
    assert.match(size, /calc\(100vw - 40px\)/);
    assert.match(size, /calc\(46vw - 59px\)/);
    assert.ok(size.endsWith("504px"));
    const comparison = html.match(/<img [^>]*apartment-ai-(?:before|after)\.webp[^>]*>/g);
    // Keep both the scrolled comparison and the interactive slider. They
    // should request the same responsive pair, not four different resources.
    assert.equal(comparison?.length, 4, service);
    const sources = comparison.map(img => {
      const srcSet = img.match(/srcSet="([^"]+)"/)?.[1];
      assert.ok(srcSet && img.includes('sizes="(min-width: 768px) 710px, 92vw"'));
      return srcSet;
    });
    assert.equal(new Set(sources).size, 2, service);
    assert.ok(comparison.every(img => img.includes('loading="lazy"')));
  }
});
