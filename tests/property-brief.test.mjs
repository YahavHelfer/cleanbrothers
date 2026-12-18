import test from "node:test";
import assert from "node:assert/strict";
import { briefMessage } from "../src/content/property-brief.ts";
import { propertyCleaningServices } from "../src/content/property-cleaning-services.ts";

for (const {key,whatsapp} of propertyCleaningServices) {
  test(key + " keeps the service and conditionally includes levels", () => {
    const apartment = briefMessage(key,"0000000");
    assert.ok(apartment.startsWith(whatsapp));
    assert.doesNotMatch(apartment,/מפלסים/);
    assert.match(briefMessage(key,"00110000"),/מפלסים: שניים/);
    for (const code of ["0010000","00000000","0000009","0000000x","",null]) {
      assert.equal(briefMessage(key,code),null);
    }
  });
}
test("unrelated services cannot use property answers",()=>assert.equal(briefMessage("general","0000000"),null));
test("revised bands, custom quotes and validated calendar dates survive redirect",()=>{
  const key="after-renovation-cleaning";
  const result=briefMessage(key,"0003100~2026-12-24");
  assert.match(result,/1,840–2,720/);
  assert.match(result,/24\/12\/2026/);
  assert.match(result,/בתמחור נפרד/);
  assert.match(briefMessage(key,"00113100"),/הצעת מחיר אישית/);
  assert.match(briefMessage("contractor-apartment-cleaning","1003100"),/הצעת מחיר אישית/);
  assert.equal(briefMessage(key,"0003100~2026-02-31"),null);
  assert.equal(briefMessage(key,"0003100~abc"),null);
});
test("quoted extras survive both channels and cannot inject free text",()=>{
  for(const {key} of propertyCleaningServices){
    const s=briefMessage(key,"0003110~2026-12-28!21010");
    assert.match(s,/פרימיום/);
    assert.match(s,/פוליש לרצפה, ניקוי ספות/);
    assert.match(s,/28\/12\/2026/);
    assert.doesNotMatch(s,/ניקוי מזגנים/);
    for(const bad of ["!31111","!20000x","!20112","!101010"])assert.equal(briefMessage(key,"0003110"+bad),null);
  }
});
