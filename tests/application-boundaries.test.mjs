import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import {
  createSourceLoader,
  elementTree,
  plain,
  projectRoot,
  resolveSourceImport,
} from "./helpers/source-module.mjs";

const publicRoutes = [
  "/", "/services", "/gallery", "/about", "/contact", "/sofa-cleaning",
  "/mattress-cleaning", "/carpet-cleaning", "/car-upholstery-cleaning",
  "/armchair-chair-cleaning", "/delicate-upholstery-cleaning",
  "/air-conditioner-cleaning", "/window-cleaning", "/post-renovation-cleaning", "/mini-central-air-conditioner-cleaning", "/privacy-policy",
  "/accessibility-statement", "/data-deletion", "/business-ac-cleaning", "/cassette-air-conditioner-cleaning",
  "/before-occupancy-cleaning", "/after-renovation-cleaning", "/contractor-apartment-cleaning",
];
const appDirectory = resolve(projectRoot, "src/app");

function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

function routeFor(file) {
  return `/${relative(appDirectory, file).split("/")
    .filter((segment) => !segment.startsWith("(") && !/^(?:page|route)\.tsx?$/.test(segment))
    .join("/")}`;
}

function sourceDependencies(filename, visited = new Set()) {
  const absolute = resolve(projectRoot, filename);
  if (visited.has(absolute) || absolute.endsWith(".css")) return visited;
  visited.add(absolute);
  for (const imported of ts.preProcessFile(readFileSync(absolute, "utf8")).importedFiles) {
    const dependency = resolveSourceImport(imported.fileName, absolute);
    if (dependency) sourceDependencies(dependency, visited);
  }
  return visited;
}

test("public and local review routes are in the site group without URL collisions", () => {
  const pages = filesIn(resolve(appDirectory, "(site)"))
    .filter((file) => file.endsWith("/page.tsx"));
  const siteRoutes = [...publicRoutes, "/[slug]", "/air-conditioner-cleaning/[city]", "/sofa-cleaning/[city]", "/mini-central-air-conditioner-cleaning/[city]", "/post-renovation-cleaning/[city]", "/guides/[topic]", "/before-occupancy-cleaning/[city]", "/contractor-apartment-cleaning/[city]"];
  assert.deepEqual(pages.map(routeFor).sort(), siteRoutes.sort());
  const allPages = filesIn(appDirectory).filter((file) => file.endsWith("/page.tsx"));
  const allRoutes = allPages.map(routeFor);
  assert.equal(new Set(allRoutes).size, allRoutes.length, "route groups must not create URL collisions");
  assert.deepEqual(allRoutes.sort(), [...siteRoutes, "/booking", "/admin", "/admin/login", "/admin/mfa/setup", "/admin/mfa/challenge", "/admin/onboarding/password", "/admin/services", "/admin/services/[serviceKey]", "/admin/preview/services/[serviceKey]", "/admin/media", "/admin/media/[id]", "/admin/pages", "/admin/pages/new", "/admin/pages/[pageId]", "/admin/pages/[pageId]/promotion", "/admin/preview/pages/[pageId]", "/admin/site", "/admin/site/[kind]", "/admin/preview/site/[kind]", "/admin/promotions", "/admin/promotions/[id]", "/admin/preview/promotions/[id]", "/admin/promotions/schedules", "/admin/preview/promotions/schedules/[id]"].sort());
});

test("business and public campaign API URLs stay outside the UI route groups; preview has no endpoint", () => {
  const handlers = filesIn(appDirectory).filter((file) => file.endsWith("/route.ts"));
  assert.deepEqual(handlers.map(routeFor).sort(), ["/admin/auth/confirm", "/admin/media/file/[id]", "/admin/media/upload", "/api/booking", "/api/cms/public-promotion", "/api/contact-lead", "/api/contact-stages", "/api/website-chat", "/api/whatsapp", "/api/whatsapp/pilot", "/cms-media/[id]"]);
  assert.equal(existsSync(resolve(appDirectory, "layout.tsx")), false);
  assert.deepEqual(
    filesIn(resolve(appDirectory, "(preview)")).map((file) => relative(appDirectory, file)),
    ["(preview)/layout.tsx"],
  );
});

test("public metadata, sitemap and robots preserve canonical routes and behavior", async () => {
  const load = createSourceLoader();
  const { businessConfig } = load("src/config/business.ts");
  for (const route of publicRoutes) {
    const routeModule = load(`src/app/(site)${route === "/" ? "" : route}/page.tsx`);
    const metadata = routeModule.metadata ?? await routeModule.generateMetadata();
    assert.equal(metadata.alternates.canonical, `${businessConfig.siteUrl}${route}`);
  }
  const sitemap = await load("src/app/sitemap.ts").default();
  assert.deepEqual(
    plain(sitemap).sort((a, b) => a.url.localeCompare(b.url)),
    [...publicRoutes, ...load("src/content/local-ac-pilot.ts").publishedLocalAcLinks.map(link => link.path), ...load("src/content/guide-routes.ts").guidePaths, ...load("src/content/local-services.ts").seoPaths].map(route => ({ url: `${businessConfig.siteUrl}${route}` }))
      .sort((a, b) => a.url.localeCompare(b.url)),
  );
  assert.deepEqual(plain(load("src/app/robots.ts").default()), {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${businessConfig.siteUrl}/sitemap.xml`,
  });
});

test("the public root retains one of each tracking integration and the early consent bootstrap", async () => {
  const load = createSourceLoader();
  const layout = await load("src/app/(site)/layout.tsx").default({ children: null });
  assert.equal(layout.type, "html");
  assert.equal(layout.props.lang, "he");
  assert.equal(layout.props.dir, "rtl");
  const nodes = elementTree(layout);
  for (const name of ["GoogleAdsTag", "BusinessEventTracker", "MarketingAttributionTracker", "MetaPixel", "CookieConsent", "Navbar", "Footer", "WhatsAppButton", "AccessibilityControls"]) {
    assert.equal(nodes.filter((node) => node.type.name === name).length, 1, name);
  }
  const bootstrap = nodes.filter((node) => node.props.id === "google-consent-defaults");
  assert.equal(bootstrap.length, 1);
  assert.equal(bootstrap[0].props.strategy, "beforeInteractive");
  assert.equal(bootstrap[0].props.children, load("src/lib/consent.ts").getGoogleConsentBootstrapScript());
  const head = nodes.find(node => node.type === "head");
  const body = nodes.find(node => node.type === "body");
  assert.equal(elementTree(head).some(node => node.props.id === "google-consent-defaults"), false);
  assert.equal(elementTree(body).some(node => node.props.id === "google-consent-defaults"), true);
  assert.ok(nodes.indexOf(bootstrap[0]) < nodes.findIndex((node) => node.type.name === "GoogleAdsTag"));
  assert.equal(nodes.filter((node) => node.props.id === "cleanbrothers-local-business-jsonld").length, 1);
});

for (const group of ["admin", "preview"]) {
  test(`${group} root is isolated from public marketing, lead forms and public navigation`, () => {
    const entry = `src/app/(${group})/layout.tsx`;
    const dependencies = [...sourceDependencies(entry)];
    if (group === "admin") {
      for (const file of filesIn(resolve(appDirectory, "(admin)"))) {
        if (/\.[jt]sx?$/.test(file)) dependencies.push(...sourceDependencies(file));
      }
      dependencies.push(...sourceDependencies("src/proxy.ts"));
    }
    // The homepage exact preview reuses these presentation sections. Their
    // functional actions render inert in preview; no tracking runtime enters
    // this graph. Keep the exception closed to the audited section set.
    const homePresentation = new Set([
      "Hero", "HeroFilm", "TrustStrip", "Services", "CleaningProcess", "BeforeAfter", "WhyChooseUs",
      "PricingGuide", "QuickPriceEstimate", "ServiceAreas", "FAQ", "FinalCTA",
    ].map(name => `src/sections/${name}.tsx`).concat([
      "src/sections/quick-estimate-content.ts",
      "src/components/GoogleCallTrackingNumber.tsx",
      "src/lib/google-call-tracking-constant.ts",
    ]));
    for (const file of dependencies) {
      const sourcePath = relative(projectRoot, file);
      // Typed page CTA targets reuse the existing WhatsApp URL builder. The
      // authenticated preview disables that target before rendering a link.
      if (!["src/lib/whatsapp.ts", "src/lib/whatsapp-messages.ts"].includes(sourcePath) && !(group === "admin" && homePresentation.has(sourcePath)))
        assert.doesNotMatch(sourcePath, /src\/(?:sections\/|app\/\(site\)\/|components\/(?:Google|Meta|BusinessEvent|MarketingAttribution|Cookie|ContactForm|WhatsApp|SummerAc)|lib\/(?:google-|meta-pixel|marketing-attribution|consent|whatsapp|contact-lead))/);
      // Admin now legitimately fetches its dedicated Auth/database service.
      assert.doesNotMatch(readFileSync(file, "utf8"), ["src/lib/whatsapp.ts", "src/lib/whatsapp-messages.ts"].includes(sourcePath)
        ? /googletagmanager\.com|connect\.facebook\.net|\b(?:gtag|fbq)\s*\(|cleanbrothers-crm|\/api\/contact-lead/
        : /googletagmanager\.com|connect\.facebook\.net|\b(?:gtag|fbq)\s*\(|cleanbrothers-crm|\/api\/contact-lead|\/api\/whatsapp/);
    }
    const load = createSourceLoader();
    const { default: Layout, metadata } = load(entry);
    assert.deepEqual(plain(metadata.robots), { index: false, follow: false });
    assert.equal(metadata.alternates, undefined, "no public canonical inherited");
    const layout = Layout({ children: null });
    assert.equal(layout.type, "html");
    assert.equal(layout.props.lang, "he");
    assert.equal(layout.props.dir, "rtl");
    assert.equal(elementTree(layout).filter((node) => node.type === "script").length, 0);
  });
}

test("admin root stays Hebrew RTL and contains no unauthenticated dashboard or marketing scripts", () => {
  for (const nodeEnv of ["development", "production"]) {
    const load = createSourceLoader({ nodeEnv });
    const AdminLayout = load("src/app/(admin)/layout.tsx").default;
    const html = renderToStaticMarkup(AdminLayout({ children: null }));
    assert.match(html, /lang="he" dir="rtl"/);
    assert.match(html, /CleanBrothers CMS/);
    assert.doesNotMatch(html, /<form|<input|<button|<script/);
    assert.equal(html.includes("אימות משתמשים טרם חובר"), false);
  }
});

test("local landing pages use approved areas, distinct copy and self canonicals", async () => {
  const load=createSourceLoader();
  const {localPages,reading,seoPaths}=load("src/content/local-services.ts");
  const {businessConfig}=load("src/config/business.ts");
  const {apartmentCities}=load("src/content/apartment-cities.ts");
  assert.equal(apartmentCities.length,28);
  assert.equal(new Set(seoPaths).size,27+apartmentCities.length);
  for (const field of ["intro","focus","details","steps","answer"]) {
    assert.equal(new Set(apartmentCities.map(p=>p[field])).size,apartmentCities.length);
  }
  assert.equal(localPages.filter(p=>p.topic==="property").length,12);
  for(const key of ["focus","intro","body","question","answer"]) {
    assert.equal(new Set(localPages.map(p=>p[key])).size,localPages.length);
  }
  for(const p of [...localPages,...reading,...apartmentCities]){
    const base=p.path.split("/")[1], param=base==="guides"?"topic":"city";
    const route=load("src/app/(site)/"+base+"/["+param+"]/page.tsx");
    assert.equal(route.dynamicParams,false);
    assert.ok(route.generateStaticParams().some(x=>x[param]===p.slug));
    const m=await route.generateMetadata({params:Promise.resolve({[param]:p.slug})});
    assert.equal(m.alternates.canonical,businessConfig.siteUrl+p.path);
    assert.equal(m.openGraph.url,m.alternates.canonical);
    assert.ok(m.title.includes(p.title));
  }
});
