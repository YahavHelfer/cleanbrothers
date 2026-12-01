import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import {
  bookingPreviewEnabled,
  productionBookingEnabled,
  isLocalBookingLab,
  localBookingDatabase,
} from "@/lib/booking-preview";

function database() {
  if (productionBookingEnabled()) {
    return createClient("https://qokukjfnlmjtggbddhkm.supabase.co", process.env.BOOKING_PILOT_SERVICE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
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
function count(value: unknown, max: number) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > max) throw Error("invalid");
  return n;
}
export async function GET(request: Request) {
  if (!bookingPreviewEnabled()) return json({}, 404);
  try {
    const q = new URL(request.url).searchParams;
    const { data, error } = await database().rpc("booking_pilot_options", {
      a: count(q.get("ac"), 40),
      s: count(q.get("seats"), 30),
      city_name: q.get("city") || "",
    });
    return error ? json({}, 503) : json(data);
  } catch {
    return json({}, 503);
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
    const db = database(),
      form = await request.formData();
    const key = String(form.get("key")),
      secret = String(form.get("secret"));
    if (!/^[a-f0-9-]{36}$/i.test(key) || !/^[a-f0-9]{64}$/.test(secret))
      return json({}, 400);
    const digest = createHash("sha256").update(secret).digest("hex");
    const action = form.get("action");
    if (action === "receipt" || action === "accept") {
      const { data, error } = await db.rpc("booking_pilot_receipt", {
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
    const payload = {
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
    if (!/^05\d{8}$/.test(payload.phone) || (!payload.ac && !payload.seats))
      return json({}, 400);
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
      const { error } = await db.storage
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
    const { data, error } = await db.rpc("booking_pilot_submit", {
      k: key,
      digest,
      p: payload,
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
  } catch {
    return json({}, 400);
  }
}
