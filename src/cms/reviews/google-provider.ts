import "server-only";
import { cache } from "react";
import { liveGoogleReviewsConfig } from "./environment";
import { validateGoogleReviews, type GoogleReviews } from "./model";

// Nested paths request only the fields rendered by the approved carousel.
export const GOOGLE_PLACE_FIELD_MASK = [
  "displayName.text", "rating", "userRatingCount", "googleMapsUri",
  "reviews.rating", "reviews.text.text", "reviews.relativePublishTimeDescription",
  "reviews.authorAttribution.displayName", "reviews.authorAttribution.uri",
  "reviews.authorAttribution.photoUri", "reviews.googleMapsUri",
].join(",");

type ObjectValue = Record<string, unknown>;
function object(value: unknown): ObjectValue | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as ObjectValue : null;
}

function mapGooglePlace(raw: unknown): GoogleReviews | null {
  const place = object(raw), displayName = object(place?.displayName);
  if (!place || !displayName || !Array.isArray(place.reviews) ||
    place.reviews.length === 0 || place.reviews.length > 5) return null;
  const mapped = validateGoogleReviews({
    placeName: displayName.text,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    googleMapsUri: place.googleMapsUri,
    reviews: place.reviews.map((value: unknown) => {
      const review = object(value), text = object(review?.text);
      return { rating: review?.rating, text: typeof text?.text === "string" ? text.text.replace(/[\r\n\t]+/g," ") : null,
        relativePublishTimeDescription: review?.relativePublishTimeDescription,
        author: review?.authorAttribution, googleMapsUri: review?.googleMapsUri };
    }),
  });
  return mapped?.reviews.length ? mapped : null;
}

// Per-worker backoff stores only a timestamp, never a Places response.
let retryAfter = 0;

// React cache is scoped to one render request. No Place response is persisted.
export const getLiveGoogleReviews = cache(async (): Promise<GoogleReviews | null> => {
  if (Date.now() < retryAfter) return null;
  const config = liveGoogleReviewsConfig();
  if (!config) {
    if (process.env.VERCEL_ENV==="production" && process.env.GOOGLE_REVIEWS_SOURCE==="google") {
      console.warn("service_reviews configuration", {
        site:process.env.VERCEL_PROJECT_ID==="prj_n7Mm1cepeKANL1jNcNjarNh9QR2A",
        branch:process.env.VERCEL_GIT_COMMIT_REF==="main",
        configured:!!process.env.GOOGLE_PLACES_API_KEY?.trim(),
        place:process.env.GOOGLE_REVIEWS_PLACE_ID==="ChIJM6V_e13OrmgRCjbDT5abAqA"
      });
    }
    return null;
  }
  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${config.placeId}?languageCode=he`, {
      headers: { "X-Goog-Api-Key": config.apiKey, "X-Goog-FieldMask": GOOGLE_PLACE_FIELD_MASK },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      if (response.status === 429) {
        const hint = response.headers.get("Retry-After");
        const seconds = Number(hint);
        const until = hint && Number.isFinite(seconds) ? Date.now() + seconds*1000 : Date.parse(hint ?? "");
        retryAfter = Math.max(Date.now()+300000, Number.isFinite(until) ? until : 0);
      }
      const reason = (await response.json().catch(()=>null))?.error?.details?.[0]?.reason;
      console.warn("service_reviews provider",response.status,
        typeof reason==="string" && /^[A-Z_]{2,64}$/.test(reason)?reason:"unknown");
      return null;
    }
    const payload=await response.json();
    const result=mapGooglePlace(payload);
    if (!result) console.warn("service_reviews invalid response",Array.isArray(payload?.reviews)?payload.reviews.length:0);
    return result;
  } catch {
    console.warn("service_reviews unavailable");
    // Google outages and malformed responses omit this optional block only.
    return null;
  }
});
