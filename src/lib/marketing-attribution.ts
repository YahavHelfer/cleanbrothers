import { hasAnalyticsConsent, hasAdStorageConsent } from "@/lib/consent";
import {
  ATTRIBUTION_COOKIE_NAME,
  ATTRIBUTION_MAX_AGE_SECONDS,
  CAMPAIGN_ATTRIBUTION_FIELDS,
  chooseFirstTouchAttribution,
  sanitizeMarketingAttribution,
  type MarketingAttribution,
} from "@/lib/marketing-attribution-shared";

export type { MarketingAttribution } from "@/lib/marketing-attribution-shared";

function parseCookieValue(name: string) {
  if (typeof document === "undefined") {
    return "";
  }

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? cookie.slice(name.length + 1) : "";
}

function getCookieOptions() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  return `Path=/; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function getStoredMarketingAttribution(): MarketingAttribution {
  if (!hasAnalyticsConsent() || !hasAdStorageConsent()) return {};
  return readTouch(parseCookieValue("cb_current_click") || parseCookieValue(ATTRIBUTION_COOKIE_NAME));
}
function readTouch(cookieValue:string):MarketingAttribution {
  if ((!hasAnalyticsConsent() || !hasAdStorageConsent())) {
    return {};
  }



  if (!cookieValue) {
    return {};
  }

  try {
    return sanitizeMarketingAttribution(
      JSON.parse(decodeURIComponent(cookieValue)),
    );
  } catch {
    return {};
  }
}

export function captureFirstTouchMarketingAttribution() {
  // Cookie access can be denied independently of local storage. Do not let
  // optional tracking break hydration, consent changes or form submission.
  try { captureFromPage(); } catch { /* No attribution in restricted browsers. */ }
}

function captureFromPage() {
  if (typeof window === "undefined" || (!hasAnalyticsConsent() || !hasAdStorageConsent())) {
    return;
  }

  const existingAttribution = readTouch(parseCookieValue(ATTRIBUTION_COOKIE_NAME));

  const searchParams = new URLSearchParams(window.location.search);
  const attribution: MarketingAttribution = {
    landing_page: window.location.pathname || "/",
  };

  for (const field of CAMPAIGN_ATTRIBUTION_FIELDS) {
    const value = searchParams.get(field)?.trim();

    if (value) {
      attribution[field] = value;
    }
  }

  if (document.referrer) {
    attribution.referrer = document.referrer;
  }

  // Keep the original acquisition intact. Never splice a new click into older campaign metadata.
  const current=sanitizeMarketingAttribution(attribution);
  // A numeric campaign ID can supersede older evidence, but is never proof of a click.
  if(current.gclid || current.gbraid || current.wbraid || current.utm_campaign || current.google_ads_campaign_id || !parseCookieValue("cb_current_click")){
    const encoded=encodeURIComponent(JSON.stringify(current));
    if(encoded!==parseCookieValue("cb_current_click") && encoded.length<3800){
      document.cookie="cb_current_click="+encoded+"; Path=/; Max-Age=1800; SameSite=Lax"+(window.location.protocol==="https:"?"; Secure":"");
      if((current.gclid || current.gbraid || current.wbraid || current.utm_campaign) && Object.keys(existingAttribution).length && JSON.stringify(chooseFirstTouchAttribution(existingAttribution,current,window.location.origin))===JSON.stringify(existingAttribution)){
        void fetch("/api/contact-stages",{method:"POST",keepalive:true,referrerPolicy:"no-referrer"}).catch(()=>{});
      }
    }
  }
  const selectedAttribution = chooseFirstTouchAttribution(
    existingAttribution,
    attribution,
    window.location.origin,
  );

  if (
    JSON.stringify(selectedAttribution) === JSON.stringify(existingAttribution)
  ) {
    return;
  }

  document.cookie = `${ATTRIBUTION_COOKIE_NAME}=${encodeURIComponent(
    JSON.stringify(selectedAttribution),
  )}; ${getCookieOptions()}`;
  if (selectedAttribution.gclid || selectedAttribution.gbraid || selectedAttribution.wbraid || selectedAttribution.utm_campaign) {
    void fetch("/api/contact-stages", { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
  }

}
