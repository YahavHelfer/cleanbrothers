import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { createSourceLoader, projectRoot } from "./helpers/source-module.mjs";

test("public routes publish unique price-free search and social metadata", async () => {
  const load = createSourceLoader({ env: { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main" } });
  const { publicPagePaths } = load("src/lib/public-routes.ts");
  const { publishedLocalAcLinks } = load("src/content/local-ac-pilot.ts");
  const pages = [...publicPagePaths, ...publishedLocalAcLinks.map(city => city.path)];
  const titles = new Set(), descriptions = new Set();
  for (const path of pages) {
    const segments = path.split("/").filter(Boolean);
    const route = join("src/app/(site)", path.slice(1), "page.tsx");
    const file = existsSync(join(projectRoot, route)) ? route : segments.length === 2
      ? "src/app/(site)/air-conditioner-cleaning/[city]/page.tsx" : "src/app/(site)/[slug]/page.tsx";
    const page = load(file);
    const metadata = page.metadata ?? await page.generateMetadata({
      params: Promise.resolve({ slug: segments[0], city: segments[1] }),
    });
    assert.equal(new URL(metadata.alternates.canonical).pathname, path);
    assert.match(metadata.title, /Clean Brothers/, path);
    assert.ok(metadata.description?.trim(), path);
    assert.doesNotMatch(metadata.title + " " + metadata.description, /(?:\d\s*(?:₪|ש[״"]?ח)|₪\s*\d)/u, path);
    for (const channel of [metadata.openGraph, metadata.twitter]) {
      assert.equal(channel.title, metadata.title, path);
      assert.equal(channel.description, metadata.description, path);
    }
    assert.ok(!titles.has(metadata.title), path);
    assert.ok(!descriptions.has(metadata.description), path);
    titles.add(metadata.title);
    descriptions.add(metadata.description);
  }
});

test("business AC service markup identifies the service once", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const page = createSourceLoader()("src/app/(site)/business-ac-cleaning/page.tsx");
  const html = renderToStaticMarkup(page.default());
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  assert.equal(schemas.filter(schema => schema["@type"] === "Service").length, 1);
});
