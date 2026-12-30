import assert from "node:assert/strict";
import test from "node:test";
import { renderToReadableStream } from "react-dom/server";
import { createSourceLoader, elementTree } from "./helpers/source-module.mjs";

const previewBranch = "review/lead-booking-20261228";
const cityRoute = service => "src/app/(site)/" + service + "/[city]/page.tsx";
const getParams = city => ({ params: Promise.resolve({ city }) });
const site = "https://www.cleanbrothers.co.il";
const production = { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" };

for (const mode of ["production", "preview"]) {
  test(`all 75 city routes render with matching SEO and visibility in ${mode}`, async () => {
    const review = mode === "preview";
    const load = createSourceLoader({
      env: review ? { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: previewBranch } : production,
    });
    const entries = [
      ...load("src/content/local-services.ts").localPages,
      ...load("src/content/apartment-cities.ts").apartmentCities,
      ...load("src/content/local-ac-pilot.ts").publishedLocalAcLinks,
    ];
    const links = new Set(entries.map(e => e.path));
    assert.equal(entries.length, 75);
    assert.equal(links.size, 75);
    const sitemap = new Set((await load("src/app/sitemap.ts").default()).map(e => e.url));
    const titles = new Set(), descriptions = new Set(), staticPaths = new Set();
    for (const service of new Set(entries.map(e => e.path.split("/")[1]))) {
      const route = load(cityRoute(service));
      assert.equal(route.dynamicParams, false);
      for (const {city} of route.generateStaticParams()) staticPaths.add("/" + service + "/" + city);
    }
    assert.deepEqual(staticPaths, links);
    for (const entry of entries) {
      const { path } = entry;
      const [, service, city] = path.split("/");
      const route = load(cityRoute(service));
      const props = getParams(city);
      const meta = await route.generateMetadata(props);
      const canonical = site + path;
      assert.equal(sitemap.has(canonical), !review, path);
      assert.equal(meta.robots?.index === false, review, path);
      if (review) assert.equal(meta.robots.follow, false, path);
      assert.equal(meta.alternates.canonical, canonical, path);
      assert.equal(meta.openGraph.url, canonical, path);
      assert.ok(meta.title && !titles.has(meta.title), path);
      assert.ok(meta.description && !descriptions.has(meta.description), path);
      titles.add(meta.title);
      descriptions.add(meta.description);
      const node = await route.default(props);
      const html = await new Response(await renderToReadableStream(node)).text();
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
      assert.equal(ids.length, new Set(ids).size, path);
      assert.equal(html.match(/<h1\b/g)?.length, 1, path);
      for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(target), path + "#" + target);
      for (const [image] of html.matchAll(/<img\b[^>]*>/g)) assert.match(image, /\salt="[^"]+"/, path);
      const data = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
        .map(m => JSON.parse(m[1]));
      const entity = data.find(x => x["@type"] === "Service");
      const trail = data.find(x => x["@type"] === "BreadcrumbList").itemListElement;
      assert.equal(entity.url, canonical, path);
      assert.equal(entity.areaServed.name, entry.city || entry.name, path);
      assert.equal(trail.at(-1).item, canonical, path);
      if (service === "post-renovation-cleaning") {
        assert.equal(trail.at(-2).item, site + "/after-renovation-cleaning", path);
        assert.match(html, /href="\/after-renovation-cleaning"/, path);
        assert.ok(meta.title.includes("ניקיון אחרי שיפוץ ב"), path);
      }
      if (service === "air-conditioner-cleaning" && review) {
        assert.doesNotMatch(html, /href="(?:tel:|https:\/\/wa\.me\/)/, path);
        assert.ok(elementTree(node).some(n => n.type?.name === "ContactForm" && n.props.review), path);
      }
      if (entry.service) {
        assert.match(html, /<img [^>]*width="1086" height="1448"[^>]*sizes="[^"]*474px"/, path);
      }
    }
  });
}

test("the AC review does not expose other previews, unknown cities or AC-only redirects", async () => {
  const check = branch => createSourceLoader({ env: { VERCEL_ENV:"preview", VERCEL_GIT_COMMIT_REF:branch } });
  const unrelated = check("review/unrelated")(cityRoute("air-conditioner-cleaning"));
  assert.equal(unrelated.generateStaticParams().length, 0);
  await assert.rejects(unrelated.default(getParams("rosh-haayin")), /404/);
  const review = check(previewBranch);
  await assert.rejects(review(cityRoute("air-conditioner-cleaning")).default(getParams("unpublished")), /404/);
  assert.equal((await review("next.config.ts").default.redirects()).length, 0);
});

test("the 22 other city links stay navigable without route prefetch", () => {
  const load = createSourceLoader({env:production});
  const { PublishedAcCityLinks } = load("src/components/PublishedAcCityLinks.tsx");
  const { publishedLocalAcLinks } = load("src/content/local-ac-pilot.ts");
  for (const {path} of publishedLocalAcLinks) {
    const groups = PublishedAcCityLinks({currentPath:path}).props.children;
    const links = elementTree(groups.type(groups.props)).filter(n => n.props.href);
    assert.equal(links.length, 22, path);
    assert.ok(links.every(n => n.props.prefetch === false && n.props.href !== path), path);
  }
});
