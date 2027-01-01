import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { createSourceLoader, elementTree, plain } from "./helpers/source-module.mjs";

const require = createRequire(import.meta.url);
const { tryToParsePath } = require("next/dist/lib/try-to-parse-path");
const buildEnv = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "review/local-ac-seo" };

test("every city agrees with the approved price matrix and keeps its own canonical and noindex", async () => {
  const load = createSourceLoader({ env: buildEnv });
  const route = load("src/app/(site)/air-conditioner-cleaning/[city]/page.tsx");
  const { localAcCityLinks, localAcBasePath, getLocalAcCity } = load("src/content/local-ac-pilot.ts");
  const titles = new Set();
  const descriptions = new Set();
  for (const { path, name } of localAcCityLinks) {
    const props = { params: Promise.resolve({ city: path.slice(localAcBasePath.length + 1) }) };
    const metadata = await route.generateMetadata(props);
    assert.equal(metadata.alternates.canonical, `https://www.cleanbrothers.co.il${path}`);
    assert.deepEqual(plain(metadata.robots), { index: false, follow: false });
    assert.doesNotMatch(metadata.description, /₪/);
    const heading = `ניקוי מזגנים ב${name}`;
    assert.equal(metadata.title, `${heading} | מחיר ושירות עד הבית | Clean Brothers`);
    // The expanded city set includes areas, commas and longer opening clauses.
    const cityLead = name === "לב השרון" ? "ניקוי מזגנים ביישובי לב השרון" : heading;
    assert.ok(metadata.description.startsWith(cityLead), path);
    assert.match(metadata.description.slice(cityLead.length), /^[., ]\s*\S/, path);
    assert.equal(metadata.description, getLocalAcCity((await props.params).city).description);
    assert.equal(metadata.openGraph.title, metadata.title);
    assert.equal(metadata.openGraph.description, metadata.description);
    titles.add(metadata.title);
    descriptions.add(metadata.description);

    const node = await route.default(props);
    const nodes = elementTree(node);
    assert.ok(!nodes.some(node => node.type === "table" || node.type?.name === "AcPriceTable"));
    assert.deepEqual(nodes.filter(node => node.type === "h1").map(node => node.props.children), [heading]);
    const pricing = nodes.find(node => node.type?.name === "AcPricingCards");
    assert.ok(pricing);
    const cards = renderToStaticMarkup(pricing);
    const pairs = [...cards.matchAll(/>([0-9]+) מזגנים <b[^>]*>([0-9,]+) ₪<\/b>/g)]
      .map(([, count, price]) => [Number(count), Number(price.replaceAll(",", ""))]);
    assert.deepEqual(pairs, [[2,398],[3,597],[4,749],[5,899],[6,1049],[7,1199],[8,1349]], path);
    const visibleCopy = nodes.flatMap(x => [x.props.children].flat(Infinity).filter(value => typeof value === "string"));
    assert.doesNotMatch(visibleCopy.join(" "), /ב־300 ₪ למזגן אחד/);
    const copy = cards + visibleCopy.join(" ") + JSON.stringify(metadata);
    assert.match(cards, /199 ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור/);
    assert.doesNotMatch(copy, /200 ₪ למזגן|מזגן אחד|מזגן עילי אחד|299 ₪|399 ₪|תוספת חניה|מינימום הזמנה/);
    for (const text of ["כולל מע״מ", "כפוף לאישור הצוות", "ניקוי בסיסי", "ניקוי עמוק", "טיפול בבעיה ספציפית"]) {
      assert.ok(copy.includes(text), text);
    }
  }
  assert.equal(titles.size, localAcCityLinks.length);
  assert.equal(descriptions.size, localAcCityLinks.length);
});

test("only the isolated preview redirects legacy pages and preserves city, API and asset routes", async () => {
  const config = createSourceLoader({ env: buildEnv })("next.config.ts").default;
  const redirects = await config.redirects();
  assert.ok(redirects.every(r => r.permanent === false && r.destination === "/air-conditioner-cleaning/petah-tikva"));
  const matchers = redirects.map(({ source }) => {
    const parsed = tryToParsePath(source);
    assert.equal(parsed.error, undefined);
    return new RegExp(parsed.regexStr);
  });
  for (const path of ["/", "/air-conditioner-cleaning", "/mini-central-air-conditioner-cleaning", "/services", "/guides/nested", "/admin/login"]) {
    assert.ok(matchers.some(regex => regex.test(path)), path);
  }
  for (const path of ["/air-conditioner-cleaning/petah-tikva", "/air-conditioner-cleaning/unknown", "/api/contact-lead", "/api/whatsapp/pilot", "/_next/image", "/images/services/photo.jpg", "/sitemap.xml", "/robots.txt"]) {
    assert.ok(!matchers.some(regex => regex.test(path)), path);
  }
  for (const env of [{ VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" }, { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "another-branch" }]) {
    const different = createSourceLoader({ env })("next.config.ts").default;
    assert.deepEqual(plain(await different.redirects()), []);
  }
});

test("the attribution release candidate uses the isolated price review routes only in Preview", async () => {
  const branch = "review/ac-mini-central-whatsapp-rc";
  const config = createSourceLoader({ env: { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: branch } })("next.config.ts").default;
  const matchers = (await config.redirects()).map(({ source }) => {
    const parsed = tryToParsePath(source);
    assert.equal(parsed.error, undefined);
    return new RegExp(parsed.regexStr);
  });
  assert.ok(matchers.some(regex => regex.test("/services")));
  for (const path of ["/", "/air-conditioner-cleaning", "/mini-central-air-conditioner-cleaning", "/air-conditioner-cleaning/petah-tikva"]) {
    assert.ok(!matchers.some(regex => regex.test(path)), path);
  }
  assert.equal(config.headers()[0].headers[0].value, "noindex, nofollow");
  const production = createSourceLoader({ env: { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: branch } })("next.config.ts").default;
  assert.deepEqual(plain(await production.redirects()), []);
  assert.deepEqual(plain(production.headers()), []);
});

test("the approved city pages are canonical, discoverable and use the shared contact affordances", async () => {
  const load = createSourceLoader({ env: { VERCEL_ENV: "production" } });
  const route = load("src/app/(site)/air-conditioner-cleaning/[city]/page.tsx");
  const cities = [
    "petah-tikva", "rosh-haayin", "herzliya", "tel-aviv",
    "ramat-gan", "givatayim", "bnei-brak", "bat-yam", "holon", "ramat-hasharon",
    "hod-hasharon", "raanana", "kfar-saba", "kiryat-ono", "rishon-lezion", "modiin-maccabim-reut",
    "netanya", "kfar-yona", "hadera", "pardes-hanna-karkur", "or-akiva", "caesarea", "harish",
    "even-yehuda", "kadima-zoran", "tel-mond", "emek-hefer", "lev-hasharon",
  ];
  const cityPaths = cities.map(city => `/air-conditioner-cleaning/${city}`);
  const siteUrl = "https://www.cleanbrothers.co.il";
  const cityLinks = load("src/content/local-ac-pilot.ts").publishedLocalAcLinks;
  assert.deepEqual(plain(cityLinks.map(link => link.path)), cityPaths);
  const { PublishedAcCityLinks } = load("src/components/PublishedAcCityLinks.tsx");
  const hubLinks = [...renderToStaticMarkup(PublishedAcCityLinks()).matchAll(/href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(hubLinks.sort(), [...cityPaths].sort());
  const { wallMountedAcServiceAreas, miniCentralServiceAreas, sofaServiceAreas, publicServiceAreas, groupServiceAreas } = load("src/config/service-areas.ts");
  for (const areas of [wallMountedAcServiceAreas, miniCentralServiceAreas, sofaServiceAreas, publicServiceAreas]) {
    const groups = groupServiceAreas(areas);
    assert.deepEqual(
      plain(groups.flatMap(group => group.areas).sort()),
      plain([...areas].sort()),
    );
    assert.ok(groups.every(group => group.name !== "יישובים נוספים"));
  }

  const citySitemap = async read => (await read("src/app/sitemap.ts").default())
    .map(item => item.url).filter(url => url.includes("/air-conditioner-cleaning/"));
  assert.deepEqual(plain(await citySitemap(load)), cityPaths.map(path => siteUrl + path));
  const preview = createSourceLoader({ env: { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "release/ac-city-pages" } });
  assert.deepEqual(plain(await citySitemap(preview)), []);
  const previewRoute = preview("src/app/(site)/air-conditioner-cleaning/[city]/page.tsx");
  for (const [index, city] of cities.entries()) {
    const props = { params: Promise.resolve({ city }) };
    const path = cityPaths[index];
    const nodes = elementTree(await route.default(props));
    assert.ok(nodes.some(node => node.type === "a" && node.props.href.startsWith("tel:")));
    assert.ok(nodes.some(node => node.type === "a" && node.props.href.startsWith("https://wa.me/") &&
      node.props["data-whatsapp-service"] === "air-conditioner-cleaning"));
    assert.ok(nodes.some(node => node.type.name === "ContactForm" && node.props.initialService));
    const related = nodes.find(node => node.type?.name === "PublishedAcCityLinks");
    assert.ok(related);
    const links = [
      ...nodes.map(node => node.props.href).filter(Boolean),
      ...[...renderToStaticMarkup(PublishedAcCityLinks(related.props)).matchAll(/href="([^"]+)"/g)].map(match => match[1]),
    ];
    assert.ok(links.includes("/air-conditioner-cleaning"));
    assert.ok(!links.includes(path));
    assert.ok(cityPaths.filter(other => other !== path).every(other => links.includes(other)));
    const metadata = await route.generateMetadata(props);
    assert.equal(metadata.robots, undefined);
    assert.equal(metadata.alternates.canonical, siteUrl + path);
    const service = nodes.find(node => node.props.id === "local-ac-service").props.data;
    assert.deepEqual(plain(service.areaServed), { "@type": ["emek-hefer", "lev-hasharon"].includes(city) ? "AdministrativeArea" : "City", name: cityLinks[index].name });
    const breadcrumbs = nodes.find(node => node.props.id === "local-ac-breadcrumbs").props.data;
    assert.equal(breadcrumbs.itemListElement.at(-1).item, siteUrl + path);
    assert.equal((await previewRoute.generateMetadata(props)).robots.index, false);
    const previewNodes = elementTree(await previewRoute.default(props));
    assert.ok(!previewNodes.some(node => node.type === "a" && /^(?:tel:|https:\/\/wa\.me\/)/.test(node.props.href)));
  }
  const telAviv = await route.generateMetadata({ params: Promise.resolve({ city: "tel-aviv" }) });
  assert.match(telAviv.description, /אישור הגעה ומחיר סופי לפי הכתובת/);
  await assert.rejects(route.default({ params: Promise.resolve({ city: "unknown" }) }), /404/);
});

test("old CMS copy, guide amounts and AC-only promotional offers are aligned in the public presentation", () => {
  const load = createSourceLoader();
  const { applyAcPriceRevision, applySofaPriceRevision, isUnalignedAcOffer } = load("src/content/ac-price-revision.ts");
  const old = "מזגן עילי בכל הספק: 199 ₪. מיני מרכזי: 450 ₪, ותעלות בתוספת 250 ₪ לכל התעלות יחד.";
  assert.equal(applyAcPriceRevision(old), "מזגן עילי ב־199 ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור, עם הנחת כמות ל־4–8 מזגנים. מיני מרכזי ב־450 ₪ למערכת כולל מע״מ. ניקוי הפתחים כלול. ניקוי פנימי של עד שש תעלות בסך הכול, רק עם ניקוי המערכת, בתוספת אחת של 440 ₪ לכל הביקור כולל מע״מ.");
  const homeCopy = "ניקוי ספות החל מ־300 ₪; מזרן יחיד החל מ־200 ₪. מזגן עילי ב־300 ₪ למזגן אחד, או 200 ₪ ליחידה בהזמנת שניים ומעלה באותו ביקור. מיני מרכזי החל מ־500 ₪.";
  const updatedHome = "ניקוי ספות החל מ־299 ₪; מזרן יחיד החל מ־200 ₪. מזגן עילי ב־199 ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור, עם הנחת כמות ל־4–8 מזגנים. מיני מרכזי ב־450 ₪ למערכת כולל מע״מ. ניקוי הפתחים כלול. ניקוי פנימי של עד שש תעלות בסך הכול, רק עם ניקוי המערכת, בתוספת אחת של 440 ₪ לכל הביקור כולל מע״מ.";
  assert.equal(applyAcPriceRevision(homeCopy), updatedHome);
  assert.equal(applyAcPriceRevision(updatedHome), updatedHome);
  assert.equal(applySofaPriceRevision("ניקוי ספת בד מתחיל ב־300 ₪, כ־130 ₪ למושב"), "ניקוי ספת בד מתחיל ב־299 ₪, כ־130 ₪ למושב");
  assert.equal(applyAcPriceRevision("ניקוי ריפודים ב־700 ₪"), "ניקוי ריפודים ב־700 ₪");
  assert.equal(isUnalignedAcOffer({ h1: "ניקוי מזגן", currentPrice: 199 }), true);
  assert.equal(isUnalignedAcOffer({ h1: "ניקוי מזרן", currentPrice: 199 }), false);
  const { getCodeGuidePage } = load("src/content/guide-pages.ts");
  const { alignAcGuide } = load("src/content/align-ac-guide.ts");
  for (const slug of ["before-booking-ac-cleaning", "ac-mini-central-and-ducts"]) {
    const original = getCodeGuidePage(slug);
    const page = alignAcGuide(slug, original);
    const copy = JSON.stringify(page);
    assert.doesNotMatch(copy, /(?:299|399|500|550|700)\s*₪|250\s*₪ לכל התעלות|200 ₪ ליחידה/);
    assert.match(copy, /199 ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור/);
    assert.match(copy, /398 ₪ לשניים/);
    assert.match(copy, /450 ₪ למערכת/);
    assert.match(copy, /440 ₪/);
    assert.equal(page.canonical, original.canonical);
    load("src/cms/pages/model.ts").validatePageDraft(page);
  }
});
