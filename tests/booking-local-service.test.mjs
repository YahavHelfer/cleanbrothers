import assert from "node:assert/strict";
import test from "node:test";
import { createSourceLoader, elementTree } from "./helpers/source-module.mjs";

// All traffic terminates in a local transport double, including the simulated production branch.
function booking(transport) {
  return createSourceLoader({
    env: { VERCEL_ENV: "production", BOOKING_PILOT_ENABLED: "1", BOOKING_SITE_TOKEN: "unit-test-only" },
    mocks: { sharp: () => { throw Error("No media expected"); }, "@supabase/supabase-js": {} },
    fetchImpl: (_, request) => transport(JSON.parse(request.body)),
  })("src/app/api/booking/route.ts");
}

const url = "https://booking.invalid/api/booking";
const headers = { "x-vercel-forwarded-for": "192.0.2.1" };
function makeRequest(overrides = {}, origin = "https://booking.invalid") {
  const body = new FormData();
  body.set("key", "00000000-0000-4000-8000-000000000000");
  body.set("secret", "b".repeat(64));
  body.set("payload", JSON.stringify({
    name: "Test", phone: "0500000000", city: "Test", address: "Test", slot: "slot-1",
    ac: 2, acTotal: 399, seats: 0, ...overrides,
  }));
  const req = new Request(url, { method: "POST", body, headers: { ...headers, origin } });
  return req.clone().arrayBuffer().then(data => {
    req.headers.set("content-length", String(data.byteLength));
    return req;
  });
}

test("booking rejects malformed and cross-origin submissions before any relay", async () => {
  let requests = 0;
  const api = booking(() => { requests++; });
  for (const invalid of [{name:"  "}, {address:"   "}, {city:"  "}, {slot:" "}, {ac:9}, {seats:1}]) {
    assert.equal((await api.POST(await makeRequest(invalid))).status, 400);
  }
  assert.equal((await api.POST(await makeRequest({}, "https://test.invalid"))).status, 403);
  assert.equal(requests, 0);
});

test("booking preserves an old tab’s key on retry, passes the price and omits marketing without consent", async () => {
  const operations = [];
  const api = booking(payload => {
    operations.push(payload);
    return Response.json("synthetic-booking");
  });
  for (let i=0; i<2; i++) {
    const reply=await api.POST(await makeRequest());
    assert.equal(reply.status,200);
    assert.equal((await reply.json()).id,"synthetic-booking");
  }
  assert.equal(operations[0].operation, "booking_pilot_submit");
  assert.equal(operations[0].args.p.acTotal,399);
  assert.deepEqual(operations[0].args.campaign,{});
  assert.equal(operations[0].args.consent,null);
  assert.deepEqual(operations[0].args, operations[1].args);
  assert.ok(!("secret" in operations[0].args));
});

test("booking maps timeout and throttling consistently without automatic resubmission", async () => {
  for(const [status, transport] of [
    [503, () => {throw new DOMException("The operation timed out", "TimeoutError");}],
    [429, () => new Response(null,{status:429})],
    [503, () => new Response(null,{status:502})],
  ]) {
    let calls=0;
    const api=booking(()=>{calls++;return transport();});
    for(const r of [await api.GET(new Request(url+"?ac=2&seats=0",{headers})), await api.POST(await makeRequest())]){
      assert.equal(r.status,status);
      assert.equal(r.headers.get("Cache-Control"), "private, no-store");
      assert.deepEqual(await r.json(),{});
    }
    assert.equal(calls,2);
  }
});

test("booking forwards recognized conflicts and never leaks server diagnostics", async () => {
  for (const code of ["retry_conflict", "slot_unavailable", "price_changed", "invalid"]) {
    const api=booking(()=>Response.json({code, detail:"do not expose"}, {status:409}));
    const r=await api.POST(await makeRequest());
    assert.equal(r.status,409);
    assert.deepEqual(await r.json(),{code});
  }
});

test("all published city metadata and navigation stay unique and point to published services", async () => {
  const load=createSourceLoader({env:{VERCEL_ENV:"production",VERCEL_GIT_COMMIT_REF:"main"}});
  const { localPages }=load("src/content/local-services.ts");
  const { apartmentCities }=load("src/content/apartment-cities.ts");
  const { publishedLocalAcLinks }=load("src/content/local-ac-pilot.ts");
  const { NearbyServices }=load("src/components/LocalServiceLinks.tsx");
  const all=[...localPages,...apartmentCities,...publishedLocalAcLinks];
  const paths=new Set(all.map(p=>p.path));
  const titles=new Set(), descriptions=new Set();
  assert.equal(paths.size,all.length);
  for (const {path} of all) {
    const [, service, slug]=path.split("/");
    const page=load("src/app/(site)/"+service+"/[city]/page.tsx");
    const meta=await page.generateMetadata({params:Promise.resolve({city:slug})});
    assert.equal(meta.alternates.canonical,"https://www.cleanbrothers.co.il"+path);
    assert.ok(meta.title && !titles.has(meta.title),path);
    assert.ok(meta.description && !descriptions.has(meta.description),path);
    titles.add(meta.title);
    descriptions.add(meta.description);
    for(const {props} of elementTree(NearbyServices({slug,current:path}))){
      if(!props.href)continue;
      assert.ok(paths.has(props.href),props.href);
      assert.notEqual(props.href,path);
      const target=localPages.find(p=>p.path===props.href);
      if(target)assert.equal(props.children,target.title);
    }
  }
});

test("public pages include the correct lazy tour, before/after, and optional booking without a live request", async () => {
  const load = createSourceLoader({env:{VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"review/qa",BOOKING_PREVIEW_ENABLED:"1"}});
  const {AirConditionerCleaningLandingPage} = load("src/components/AirConditionerCleaningLandingPage.tsx");
  const ac = AirConditionerCleaningLandingPage({bookingHref:"/booking?service=ac"});
  const acTree = elementTree(ac.type(ac.props));
  assert.ok(acTree.some(node=>node.type?.name==="AcPartsComparison"));
  assert.ok(acTree.some(node=>node.props.href==="/booking?service=ac"));
  const { renderToStaticMarkup } = await import("react-dom/server");
  // The AC page now serves two local CleaningFilm clips instead of TeamCleaningTour.
  const clips = acTree.filter(node => node.type?.name === "CleaningFilm");
  assert.equal(clips.length, 2);
  for (const [index, src, steps] of [[0, "/tour/ac-real-tagged.mp4", 7], [1, "/tour/ac-results.mp4", 4]]) {
    const markup = renderToStaticMarkup(clips[index]);
    const videos = markup.match(/<video\b[^>]*>/g) ?? [];
    assert.equal(videos.length, 1);
    assert.match(videos[0], /preload="none"/);
    assert.ok(videos[0].includes(`src="${src}"`));
    if (index === 0) assert.match(videos[0], /poster="\/tour\/ac-real-poster\.webp"/);
    else assert.doesNotMatch(videos[0], /\sposter=/);
    assert.equal(markup.match(/aria-pressed=/g)?.length, steps);
    assert.equal(markup.match(/aria-pressed="true"/g)?.length, 1);
  }
  for(const service of ["after-renovation-cleaning", "before-occupancy-cleaning", "contractor-apartment-cleaning"]){
    const landing=load("src/app/(site)/"+service+"/page.tsx").default();
    const tree=elementTree(landing.type(landing.props));
    const tours=tree.filter(x=>x.type?.name==="TeamCleaningTour");
    assert.equal(tours.length,1,service);
    assert.equal(tours[0].props.service,service);
    const html=renderToStaticMarkup(tours[0]);
    assert.match(html, /<video[^>]*preload="none"/);
    assert.doesNotMatch(html, /<video[^>]*\s(?:src|poster)=/);
    assert.match(html, service==="before-occupancy-cleaning" ? /שלב 1 מתוך 7/ : /שלב 1 מתוך 8/);
  }
});

test("booking uses one current consented touch without mixing an old click into it", async () => {
  const forwarded = [];
  const api = booking(({ args }) => {
    forwarded.push(args);
    return Response.json("synthetic-booking");
  });
  const first = { utm_campaign: "original", gclid: "synthetic_old" };
  const encode = value => encodeURIComponent(JSON.stringify(value));
  for (const [choice, current, expected] of [
    ["accepted", { wbraid: "synthetic_new", landing_page: "/ac", unknown: "ignored" }, { wbraid: "synthetic_new" }],
    ["accepted", { google_ads_campaign_id: "123456" }, { google_ads_campaign_id: "123456" }],
    ["accepted", { landing_page: "/contact" }, {}],
    ["accepted", "malformed", {}],
    ["accepted", null, first],
    ["rejected", { gclid: "synthetic_new" }, {}],
  ]) {
    const req = await makeRequest();
    req.headers.set("cookie", "cb_analytics_consent=" + choice + "; cb_first_touch_attribution=" + encode(first)
      + (current === null ? "" : "; cb_current_click=" + (current === "malformed" ? "%ZZ" : encode(current))));
    assert.equal((await api.POST(req)).status, 200);
    assert.deepEqual(forwarded.at(-1).campaign, expected);
    assert.equal(Boolean(forwarded.at(-1).consent), choice === "accepted");
  }
});

test("public AC availability requires the server package amount, including discounts", async () => {
  let calls = 0;
  let serverTotal;
  const api = booking(() => { calls++; return Response.json({ acTotal: serverTotal }); });
  const lookup = q => api.GET(new Request(url+"?ac="+q+"&seats=0",{headers}));
  for (const q of [1, 9]) assert.equal((await lookup(q)).status, 400);
  assert.equal(calls, 0);
  for (const [q, amount] of [[2,398],[3,597],[4,749],[5,899],[6,1049],[7,1199],[8,1349]]) {
    serverTotal = amount;
    assert.equal((await lookup(q)).status, 200);
    serverTotal++;
    const conflict = await lookup(q);
    assert.equal(conflict.status, 409);
    assert.deepEqual(await conflict.json(), {code:"price_changed"});
  }
});

test("wall AC initial SSR and booking link agree with the offered quantities", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { WallOffer, WallOfferScope } = createSourceLoader()("src/components/WallOffer.tsx");
  const markup = renderToStaticMarkup(createElement(WallOfferScope, null,
    createElement(WallOffer, { bookingHref: "/booking?service=ac#dates" })));
  const options = [...markup.matchAll(/<option value="([0-9]+)"/g)].map(match => Number(match[1]));
  assert.deepEqual(options, [2, 3, 4, 5, 6, 7, 8]);
  assert.match(markup, /<option value="2" selected=""/);
  assert.match(markup, /<output[^>]*>.*<strong>398 ₪<\/strong><\/output>/);
  assert.match(markup, /href="\/booking\?service=ac&amp;ac=2#dates"/);
  assert.match(markup, /199 ₪/);
  assert.match(markup, /בהזמנת שני מזגנים ומעלה באותו ביקור/);
  assert.match(markup, /כולל מע״מ/);
  assert.match(markup, /חבילות מוזלות ל־4–8 מזגנים/);
  assert.doesNotMatch(markup, /299 ₪|399 ₪|מזגן אחד/);
});

test("booking sends each wall AC quantity and total unchanged for server verification", async () => {
  const requests = [];
  const api = booking(payload => { requests.push(payload); return Response.json("synthetic"); });
  for (const [ac, acTotal] of [[2,398],[3,597],[4,749],[5,899],[6,1049],[7,1199],[8,1349]]) {
    const response = await api.POST(await makeRequest({ac, acTotal}));
    assert.equal(response.status, 200);
    const {operation, args} = requests.at(-1);
    assert.equal(operation, "booking_pilot_submit");
    assert.equal(args.p.ac, ac);
    assert.equal(args.p.acTotal, acTotal);
  }
  assert.equal(requests.length, 7);
});
