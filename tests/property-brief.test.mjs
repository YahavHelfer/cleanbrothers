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
