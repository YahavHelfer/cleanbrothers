import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createSourceLoader, projectRoot, plain } from "./helpers/source-module.mjs";

// Frozen production release, independently verified against all 324 Vercel
// source-file SHA1 values. Never derive the baseline from the working tree.
const baseline = "995a756e8ffd4f3becd6683e0c5326a58e6fcfbc";
const files = execFileSync("git", ["ls-tree", "-r", "--name-only", baseline, "src"], { encoding: "utf8" })
  .trim().split("\n").filter(file => /\.tsx?$/.test(file));
const overrides = Object.fromEntries(files.map(file => [resolve(projectRoot, file),
  execFileSync("git", ["show", `${baseline}:${file}`], { encoding: "utf8" })]));
const env = { VERCEL: "1", VERCEL_ENV: "production", VERCEL_PROJECT_ID: "prj_n7Mm1cepeKANL1jNcNjarNh9QR2A", VERCEL_GIT_COMMIT_REF: "main" };
const before = createSourceLoader({ env, sourceOverrides: overrides });
const after = createSourceLoader({ env });
// The AC page is intentionally changed in this PR. Freeze its prepared
// revision separately; the other 18 pages still use the verified production
// baseline above. This snapshot is not a claim that it has been deployed.
const acRelevanceRevision = "295d2154cc227f50d201fa5942bd8319bd62c42f";
const acFiles = execFileSync("git", ["ls-tree", "-r", "--name-only", acRelevanceRevision, "src"], { encoding: "utf8" })
  .trim().split("\n").filter(file => /\.tsx?$/.test(file));
const acExpected = createSourceLoader({ env, sourceOverrides: Object.fromEntries(acFiles.map(file => [resolve(projectRoot, file),
  execFileSync("git", ["show", `${acRelevanceRevision}:${file}`], { encoding: "utf8" })])) });
const pages = files.filter(file => file.startsWith("src/app/(site)/") && file.endsWith("/page.tsx") && !file.includes("[slug]"));
assert.equal(pages.length, 19);
function canonicalReactIds(html) {
  const ids = new Map();
  return html.replace(/_R_[a-z0-9]+_/gi, id => {
    if (!ids.has(id)) ids.set(id, `_R_CANON_${ids.size}_`);
    return ids.get(id);
  });
}
function approvedPropertyCopy(html) {
  // Only the four requested landing-page clarifications may differ from live.
  return html
    .replace('>אחרי שיפוץ</h3>', '>ניקיון אחרי שיפוץ</h3>')
    .replace('>לפני אכלוס</h3>', '>ניקיון לפני אכלוס ודירה חדשה מקבלן</h3>')
    .replace('מתכננים ניקיון לדירה חדשה או יד שנייה לקראת הכניסה.', 'מתכננים ניקיון לדירה חדשה מקבלן או לדירה יד שנייה לפני כניסה.')
    .replace('הגישה לנכס, זמינות מים וחשמל ומועד הכניסה המתוכנן.', 'היישוב, הקומה, המעלית והחניה לציוד; זמינות מים וחשמל ומועד הכניסה המתוכנן.');
}
function approvedDuctCopy(html) {
  const priorCopy = "ניקוי תעלות אינו כלול ב־450 ₪. אפשר להזמין ניקוי תעלות בתוספת 250 ₪ לכל התעלות יחד, באמצעות מברשת ייעודית ושואב תעשייתי. מספר התעלות והיקף העבודה מסוכמים לפני התיאום.";
  const revisedCopy = "היקף ניקוי התעלות והמחיר נקבעים לאחר בדיקת גישה ומוסכמים לפני התיאום.";
  assert.equal(html.split(priorCopy).length, 2, "frozen service card must contain exactly one old price statement");
  return html.replace(priorCopy, revisedCopy);
}
// Production a2c49b8, tree verified on 24 Dec. Keep the older HTML and metadata
// contract pinned separately, including the explicitly approved copy changes.
const historicDigests = {
  "src/app/(site)/about/page.tsx": "8a7d279a2c1237a322b2610af4358b2a48c16a22dcb393910511728152c1f89d",
  "src/app/(site)/air-conditioner-cleaning/page.tsx": "3dad3b838f88104cf2dfcae44e38e58592bdc33da7d9a58805f9635aacc68931",
  "src/app/(site)/armchair-chair-cleaning/page.tsx": "fb0a17db7d0de1901fba285efbeca438e99100a46eb4011147e59d441553cfa8",
  "src/app/(site)/business-ac-cleaning/page.tsx": "10c7b7414cec9ca7820ecb0a0e97ea908309a4043fb779bb96db988c60fc8423",
  "src/app/(site)/car-upholstery-cleaning/page.tsx": "2b1b3b061f2a0fe591ab8e827dbab1aba67a2d2cc664bae6053c5e4e5fa62d2c",
  "src/app/(site)/carpet-cleaning/page.tsx": "976f66defe89c1014acdf8ff1203b0d9e5bc655425c5571a59dfe20f7cda827a",
  "src/app/(site)/contact/page.tsx": "36c3eb94fac11772ea1d75d050c32097007c4f576ff0df037a38e3be013c5837",
  "src/app/(site)/delicate-upholstery-cleaning/page.tsx": "5e780c7dc5b57a1b31209754312ba63f25acb32f400fc4bc92841c0b8645b6dc",
  "src/app/(site)/gallery/page.tsx": "85711d7922efc82d63b8eb0449a3089f942aa79fabab14135561ddb1dfcff3d2",
  "src/app/(site)/mattress-cleaning/page.tsx": "8b4d19ae21030c9e6a3ca2633ad80bea95e1dd6e1cf634ab8fc15c513aa75074",
  "src/app/(site)/mini-central-air-conditioner-cleaning/page.tsx": "4ae9310364a4ad39ce7a9ebd674597784f5d2c3d047693e3254ffeb89be2e195",
  "src/app/(site)/page.tsx": "36d20db8148fa5bfa032c757f91bce597b584bc5db1eaecc92e39f2630920a9b",
  "src/app/(site)/post-renovation-cleaning/page.tsx": "e935819b3dfec78e5b98549735960854a3e6ce33eedd881b50015589a18838cd",
  "src/app/(site)/privacy-policy/page.tsx": "1567ff3e473109cb720e11b6d6d9d73b70643683ca612b2c0e8936c260d059a4",
  "src/app/(site)/services/page.tsx": "f3635f124a030f6363c7d0e209d21082792b0e33094b6fb98fc4374bc8c41951",
  "src/app/(site)/sofa-cleaning/page.tsx": "a8679590c208b2bc74ab8821624fd7b908ed8222311d6fbc7dc7b3d54128b86b",
  "src/app/(site)/window-cleaning/page.tsx": "2f151dd290db8a87602ee7055e5ba509297d70f5c8c717bb46c59b5956507d15"
};
const releaseTree = "3059b42d8fa5805c62b9f12bab3a828d0d6565dd";
const releaseFiles = execFileSync("git", ["ls-tree", "-r", "--name-only", releaseTree, "src"], { encoding: "utf8" })
  .trim().split("\n").filter(file => /\.tsx?$/.test(file));
const release = createSourceLoader({ env, sourceOverrides: Object.fromEntries(releaseFiles.map(file =>
  [resolve(projectRoot, file), execFileSync("git", ["show", releaseTree + ":" + file], {encoding:"utf8"})])) });
assert.deepEqual(pages.filter(file => historicDigests[file]), Object.keys(historicDigests));
for (const file of pages) test(`${file.endsWith('/air-conditioner-cleaning/page.tsx') ? 'prepared AC relevance revision' : 'verified deployed page content, links and metadata'} retained: ${file}`, async () => {
  const oldPage = file.endsWith('/air-conditioner-cleaning/page.tsx') ? acExpected(file) : before(file), newPage = after(file);
  const original = renderToStaticMarkup(await oldPage.default());
  const current = renderToStaticMarkup(await newPage.default());
  const expected = file.endsWith('/post-renovation-cleaning/page.tsx') ? approvedPropertyCopy(original) :
    file.endsWith('/services/page.tsx') ? approvedDuctCopy(original) :
    file.endsWith('/contact/page.tsx') ? original.replace(
      '<option value="after_renovation">ניקיון אחרי שיפוץ</option>',
      '<option value="after_renovation">ניקיון אחרי שיפוץ</option><option value="contractor_apartment">ניקיון דירות מקבלן</option>',
    ) : original;

  const metadata = async page => plain(page.metadata ?? await page.generateMetadata());
  const expectedMetadata = await metadata(oldPage);
  for (const fields of [expectedMetadata, expectedMetadata.openGraph, expectedMetadata.twitter]) {
    if (!fields) continue;
    for (const key of ["title", "description", "siteName"]) {
      if (typeof fields[key] === "string") fields[key] = fields[key].replaceAll("CleanBrothers", "Clean Brothers");
    }
    if (file.endsWith("/contact/page.tsx")) {
      fields.title = "יצירת קשר והצעות מחיר לשירותי ניקיון | Clean Brothers";
      fields.description = "רוצים לתאם ניקוי או לברר מחיר? שלחו פרטים ותמונות בוואטסאפ, התקשרו לצוות או השאירו פנייה לגבי השירות באזורכם.";
    }
  }
  if (historicDigests[file]) {
    assert.equal(createHash("sha256").update(canonicalReactIds(expected) + "\n" + JSON.stringify(expectedMetadata)).digest("hex"), historicDigests[file]);
    assert.ok(releaseFiles.includes(file));
    const pinned = release(file);
    assert.equal(canonicalReactIds(current), canonicalReactIds(renderToStaticMarkup(await pinned.default())));
    assert.deepEqual(await metadata(newPage), await metadata(pinned));
  } else {
    assert.equal(canonicalReactIds(current), canonicalReactIds(expected));
    assert.deepEqual(await metadata(newPage), expectedMetadata);
  }
});
