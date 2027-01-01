import { createHash, createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { permittedWallAcCount, permittedWallAcTotal } from "@/content/local-ac-prices";
import { buildConsentSnapshotFromCookie } from "@/lib/consent";
import { ATTRIBUTION_COOKIE_NAME, CONSENT_COOKIE_NAME, CAMPAIGN_ATTRIBUTION_FIELDS, sanitizeMarketingAttribution } from "@/lib/marketing-attribution-shared";
import {
  bookingPreviewEnabled,
  productionBookingEnabled,
  isLocalBookingLab,
  localBookingDatabase,
} from "@/lib/booking-preview";

function database() {
  const ref = process.env.BOOKING_PREVIEW_SUPABASE_REF;
  const key = process.env.BOOKING_PREVIEW_SERVICE_KEY;
  if (isLocalBookingLab() && key) {
    return createClient(localBookingDatabase, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  if (
    !ref ||
    !/^[a-z]{20}$/.test(ref) ||
    ref === "qokukjfnlmjtggbddhkm" ||
    !key
  )
    throw Error("offline");
  return createClient("https://" + ref + ".supabase.co", key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
async function bookingRpc(request: Request, operation: string, args: Record<string, unknown>) {
  if (!productionBookingEnabled()) {
    if (operation === "booking_pilot_submit" && args.images)
      return database().rpc("booking_pilot_submit_media", { ...args, campaign: {}, consent: null });
    return database().rpc(operation, args);
  }
  const token = process.env.BOOKING_SITE_TOKEN!;
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (!address) throw Error("offline");
  const client = createHmac("sha256", token).update(address).digest("hex");
  if (operation === "booking_pilot_submit") {
    const cookies = new Map((request.headers.get("cookie") || "").split(/;\s*/).map(pair => {
      const i = pair.indexOf("=");
      return [pair.slice(0,i), pair.slice(i+1)] as const;
    }));
    const consent = buildConsentSnapshotFromCookie(cookies.get(CONSENT_COOKIE_NAME));
    let campaign = {};
    if (consent) {
      try {
        // Follow the contact forms. Never combine an earlier click ID with
        // a later campaign, or substitute old evidence for a malformed touch.
        const touch = cookies.get("cb_current_click") ?? cookies.get(ATTRIBUTION_COOKIE_NAME);
        const source = sanitizeMarketingAttribution(JSON.parse(decodeURIComponent(touch || "{}")));
        campaign = Object.fromEntries(CAMPAIGN_ATTRIBUTION_FIELDS.filter(key => source[key]).map(key => [key,source[key]]));
      } catch { /* A malformed optional cookie must not interrupt a booking. */ }
    }
    args = { ...args, campaign, consent };
  }
  const r = await fetch("https://cleanbrothers-crm.vercel.app/api/integrations/booking", {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ operation, args, client }),
  });
  if (r.status === 429) throw Error("rate_limited");
  if (r.status === 409) return { data: null, error: { message: (await r.json()).code } };
  if (!r.ok) throw Error("offline");
  return { data: await r.json(), error: null };
}
function failure(err: unknown) {
  // AbortSignal.timeout rejects with a DOMException whose message varies by runtime.
  if (err && typeof err === "object" && "name" in err && err.name === "TimeoutError") return json({},503);
  if (err instanceof Error && err.message === "rate_limited") return json({},429);
  if (err instanceof Error && ["offline","TimeoutError","fetch failed"].includes(err.message)) return json({},503);
  return json({},400);
}
function count(value: unknown, max: number) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > max) throw Error("invalid");
  return n;
}
export async function GET(request: Request) {
  if (!bookingPreviewEnabled()) return json({}, 404);
  try {
    const q = new URL(request.url).searchParams;
    if (q.get("view") === "property") {
      if (!productionBookingEnabled()) return json({},404);
      const { data,error } = await bookingRpc(request,"property_visit_options_v1",{});
      if (error || !Array.isArray(data?.dates)) return json({},503);
      return json({
        dates:data.dates.filter((d:unknown)=>typeof d==="string" && /^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(d)).slice(0,5),
      });
    }
    const a = count(q.get("ac"), 40), s = count(q.get("seats"), 30);
    if (productionBookingEnabled() && (!permittedWallAcCount(a) || s !== 0)) return json({}, 400);
    const { data, error } = await bookingRpc(request, "booking_pilot_options", {
      a, s, city_name: q.get("city") || "",
    });
    if (error) return error.message === "price_changed" ? json({ code: "price_changed" }, 409) : json({}, 503);
    if (productionBookingEnabled() && !permittedWallAcTotal(a, data?.acTotal))
      return json({ code: "price_changed" }, 409);
    if (productionBookingEnabled()) {
      const options = { ...data };
      delete options.single;
      return json(options);
    }
    return json(data);
  } catch (err) {
    return failure(err);
  }
}
export async function POST(request: Request) {
  if (!bookingPreviewEnabled()) return json({}, 404);
  const expectedOrigin = isLocalBookingLab()
    ? "http://" + request.headers.get("host")
    : new URL(request.url).origin;
  if (request.headers.get("origin") !== expectedOrigin) return json({}, 403);
  // Reject chunked and oversized bodies before parsing multipart data.
  const bytes = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > 4_000_000)
    return json({}, 413);
  try {
    const form = await request.formData();
    const key = String(form.get("key")),
      secret = String(form.get("secret"));
    if (!/^[a-f0-9-]{36}$/i.test(key) || !/^[a-f0-9]{64}$/.test(secret))
      return json({}, 400);
    const digest = createHash("sha256").update(secret).digest("hex");
    const action = form.get("action");
    if (action === "receipt" || action === "accept") {
      const { data, error } = await bookingRpc(request, "booking_pilot_receipt", {
        k: key,
        digest,
        accept_amount:
          action === "accept" ? count(form.get("amount"), 200000) : null,
      });
      return error ? json({}, 409) : json(data);
    }
    const source = JSON.parse(String(form.get("payload")));
    const { name, phone, city, address, slot } = source;
    if (
      ![name, phone, city, address, slot].every(
        (v) => typeof v === "string" && v.length > 0 && v.length <= 160,
      )
    )
      return json({}, 400);
    const conditions = source.conditions ?? [];
    const access = source.access ?? "";
    if (!Array.isArray(conditions) || conditions.length > 5 ||
        conditions.some(value => !["ניקוי תקופתי","ריח לא נעים","סימני עובש","טפטוף","קירור חלש"].includes(value)) ||
        typeof access !== "string" || access.length > 320) return json({},400);
    const payload = {
      ...(source.retentionWhatsApp === true ? { retentionWhatsApp: true } : {}),
      ...(conditions.length ? {conditions: [...new Set(conditions)].sort()} : {}),
      ...(access.trim() ? {access: access.trim()} : {}),
      name: name.trim(),
      phone: phone.replace(/[ -]/g, ""),
      city,
      address: address.trim(),
      slot,
      ac: count(source.ac, 40),
      seats: count(source.seats, 30),
      acTotal: count(source.acTotal, 100000),
      photo: "",
    };
    if (payload.name.length < 2 || payload.address.length < 3 || !payload.city.trim() || !payload.slot.trim() ||
        !/^05\d{8}$/.test(payload.phone) || (!payload.ac && !payload.seats))
      return json({}, 400);
    // A replay may be from an older tab. The transactional booking RPC checks
    // an existing request first and enforces quantity and price for new ones.
    if (productionBookingEnabled() && (payload.ac < 1 || payload.ac > 8 || payload.seats || form.get("photo")))
      return json({}, 400);
    const attachments = form.getAll("acPhoto");
    if (attachments.length > 3 || (attachments.length && (!payload.ac || payload.seats))) return json({},400);
    const images: string[] = [];
    for (const file of attachments) {
      if (!(file instanceof File) || !file.size || file.size > 850000) return json({},413);
      const pipeline = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 24_000_000});
      const metadata = await pipeline.metadata();
      if (!["jpeg","png","webp"].includes(metadata.format || "") || (metadata.pages ?? 1) > 1) return json({},415);
      const bytes = await pipeline.rotate().resize({width:1200,height:1200,fit:"inside",withoutEnlargement:true}).jpeg({quality:75}).toBuffer();
      if (bytes.length > 900000) return json({},413);
      images.push(bytes.toString("base64"));
    }
    const photo = form.get("photo");
    if (photo instanceof File && photo.size) {
      if (photo.size > 3_500_000) return json({}, 413);
      const pipeline = sharp(Buffer.from(await photo.arrayBuffer()), {
        limitInputPixels: 24_000_000,
      });
      const { format } = await pipeline.metadata();
      if (!format || !["jpeg", "png", "webp"].includes(format))
        return json({}, 415);
      const image = await pipeline
        .rotate()
        .resize({
          width: 1400,
          height: 1400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 78 })
        .toBuffer();
      payload.photo =
        key + "/" + createHash("sha256").update(image).digest("hex") + ".jpg";
      const { error } = await database().storage
        .from("booking-preview-private")
        .upload(payload.photo, image, {
          contentType: "image/jpeg",
          upsert: false,
        });
      if (
        error &&
        String(error.statusCode) !== "409" &&
        !/already exists/i.test(error.message)
      )
        return json({}, 503);
    }
    const { data, error } = await bookingRpc(request, "booking_pilot_submit", {
      k: key,
      digest,
      p: payload,
      ...(images.length ? {images} : {}),
    });
    if (error)
      return json(
        {
          code:
            /slot_unavailable|price_changed|retry_conflict/.exec(
              error.message,
            )?.[0] || "invalid",
        },
        409,
      );
    return json({ id: data });
  } catch (err) {
    return failure(err);
  }
}
