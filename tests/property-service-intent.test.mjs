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
