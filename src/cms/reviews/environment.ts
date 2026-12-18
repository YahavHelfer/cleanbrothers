import "server-only";
import { approvedHomePreview } from "@/cms/home/environment";
import { approvedCmsProductionIdentity, CMS_VERCEL_PROJECT_ID } from "@/cms/production-environment";

const PREVIEW_PLACE_ID = "ChIJM6V_e13OrmgRCjbDT5abAqA";

export function liveGoogleReviewsConfig(): { placeId: string; apiKey: string } | null {
  // The static production website can serve Places reviews without activating CMS storage.
  const staticSite = process.env.CMS_SUPABASE_URL === undefined &&
    process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_ID === CMS_VERCEL_PROJECT_ID && process.env.VERCEL_GIT_COMMIT_REF === "main";
  const placeId = process.env.GOOGLE_REVIEWS_PLACE_ID;
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (process.env.GOOGLE_REVIEWS_SOURCE !== "google" ||
    (!staticSite && !approvedHomePreview() && !approvedCmsProductionIdentity()) ||
    !placeId || !/^ChIJ[A-Za-z0-9_-]{20,80}$/.test(placeId) || placeId !== PREVIEW_PLACE_ID ||
    !apiKey?.trim()) return null;
  return { placeId, apiKey };
}
