import { buildConsentSnapshotFromCookie, type ConsentSnapshot } from "./consent.ts";
import { appendWhatsAppAttributionMarker } from "./whatsapp-attribution.ts";
import type { MarketingAttribution } from "./marketing-attribution-shared.ts";

export const WHATSAPP_PILOT = {
  campaign: "23984473561",
  content: "cb_wa_site_pilot_ac_829688140730",
  service: "air-conditioner-cleaning",
} as const;

const wallAcPilotContents = new Set(["cb_wa_site_pilot_ac_wash_20261119", "cb_wa_site_pilot_ac_831708035924"]);
const MINI_CENTRAL_SERVICE = "mini-central-air-conditioner-cleaning";
const MINI_CENTRAL_CAMPAIGN = "24326429732";
const SOFA_CAMPAIGN = "23993295754";
const upperLandingCreatives = new Set(["832923789588", "832923789726", "833059095512", "832975518463"]);
const businessLandingCreative = "830161574376";
const sofaLandingCreatives = new Set(["828633435253", "828633435487", "831317194280"]);
const TEL_AVIV_CREATIVE = "833071999096";
const TEL_AVIV_LANDING = "/air-conditioner-cleaning/tel-aviv";
const miniCentralCreatives = new Set([
  "829563936387",
  "828718026646",
  "832970587188",
  "832970559246",
]);
const MATTRESS_PILOT = {
  campaign: "24321860077",
  creative: "828601551081",
  service: "mattress-cleaning",
} as const;
const PROPERTY_CLEANING_CAMPAIGN = "24316104947";
const propertyCleaningCreatives = new Map([
  ["833450102044", "before-occupancy-cleaning"],
  ["833395742853", "after-renovation-cleaning"],
  ["833450334937", "contractor-apartment-cleaning"],
]);
const propertyServices = new Set<string>(["after-renovation-cleaning", "before-occupancy-cleaning", "contractor-apartment-cleaning"]);

export function usesPropertyClickProof(service: unknown) {
  return process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF === "1" &&
    typeof service === "string" && propertyServices.has(service);
}
export function usesServiceGroupClickProof(service: unknown, campaign?: string, creative?: string) {
  if (process.env.NEXT_PUBLIC_PROPERTY_CLICK_PROOF !== "1" || !/^[0-9]{1,20}$/.test(creative ?? "")) return false;
  // Other established cohorts on this campaign retain their original landing routes.
  if (service === WHATSAPP_PILOT.service && creative !== TEL_AVIV_CREATIVE && creative !== businessLandingCreative && creative !== "832975518463") {
    return campaign === WHATSAPP_PILOT.campaign;
  }
  if (service === MINI_CENTRAL_SERVICE) return campaign === WHATSAPP_PILOT.campaign;
  // Preserve the existing business and competitor cohorts outside the domestic sofa group.
  return service === "sofa-cleaning" && campaign === SOFA_CAMPAIGN &&
    creative !== "828633435253" && creative !== "831317194280";
}

const maximumPilotDuration = 14 * 86400000;

export type WhatsAppPilotCohort = "mini_central" | "wall_wash" | "original_ac" | "tel_aviv" | "landing_ads" | "property_cleaning" | "mattress";
export type WhatsAppPilotGate =
  | "campaign_not_approved"
  | "pilot_closed_or_disabled"
  | "gclid_missing_or_invalid"
  | "consent_unavailable"
  | "eligible";

export function isWhatsAppPilotWindowOpen(env: Record<string, string | undefined>, now = Date.now(), service?: string, content?: string, campaign?: string) {
  if (usesServiceGroupClickProof(service, campaign, content)) return true;
  if (service === WHATSAPP_PILOT.service && content === TEL_AVIV_CREATIVE) {
    const setting = env.WHATSAPP_TEL_AVIV_PILOT_START_AT ?? "";
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(setting)) return false;
    const start = Date.parse(setting);
    return Number.isFinite(start) && new Date(start).toISOString() === setting.replace(/Z$/, ".000Z") &&
      now >= start && now < start + maximumPilotDuration;
  }
  if (usesPropertyClickProof(service)) return /^[0-9]{1,20}$/.test(content ?? "");
  const propertyCleaning = content !== undefined && propertyCleaningCreatives.has(content) &&
    propertyCleaningCreatives.get(content) === service;
  const mattress = service === MATTRESS_PILOT.service && content === MATTRESS_PILOT.creative;
  if (propertyCleaning || mattress || (content && landingCreativeMatchesService(service, content))) {
    const startAt = (propertyCleaning
      ? env.WHATSAPP_PROPERTY_CLEANING_PILOT_START_AT
      : mattress ? env.WHATSAPP_MATTRESS_PILOT_START_AT
      : env.WHATSAPP_LANDING_ADS_PILOT_START_AT) ?? "";
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(startAt)) return false;
    const start = Date.parse(startAt);
    return Number.isFinite(start) &&
      new Date(start).toISOString() === startAt.replace(/Z$/, ".000Z") &&
      now >= start && now < start + maximumPilotDuration;
  }
  const wallWash = service === WHATSAPP_PILOT.service && wallAcPilotContents.has(content ?? "");
  if (service === MINI_CENTRAL_SERVICE || wallWash) {
    if (wallWash && env.WHATSAPP_ATTRIBUTION_PILOT_ENABLED !== "1") return false;
    const startAt = wallWash ? env.WHATSAPP_WALL_WASH_PILOT_START_AT : env.WHATSAPP_MINI_CENTRAL_PILOT_START_AT;
    const start = Date.parse(startAt ?? "");
    const originalEnd = start + maximumPilotDuration;
    const extensionStart = Date.parse(env.WHATSAPP_MINI_CENTRAL_PILOT_EXTENSION_START_AT ?? "");
    const end = !wallWash && extensionStart === originalEnd
      ? originalEnd + maximumPilotDuration
      : originalEnd;
    return now >= start && now < end;
  }
  const start = Date.parse(env.WHATSAPP_ATTRIBUTION_PILOT_START_AT ?? "");
  const end = Date.parse(env.WHATSAPP_ATTRIBUTION_PILOT_END_AT ?? "");
  return env.WHATSAPP_ATTRIBUTION_PILOT_ENABLED === "1" &&
    Number.isFinite(start) && Number.isFinite(end) &&
    end > start && end - start <= maximumPilotDuration && now >= start && now < end;
}

function landingCreativeMatchesService(service: unknown, content: string) {
  if (service === "sofa-cleaning") return sofaLandingCreatives.has(content);
  if (service === "business-ac-cleaning") return content === businessLandingCreative;
  return service === WHATSAPP_PILOT.service && upperLandingCreatives.has(content);
}

function getWhatsAppPilotCohort(service: unknown, attribution: MarketingAttribution): WhatsAppPilotCohort | null {
  if (attribution.utm_source !== "google" || attribution.utm_medium !== "cpc") return null;
  const campaign = attribution.utm_campaign;
  if (attribution.google_ads_campaign_id && attribution.google_ads_campaign_id !== campaign) return null;
  const content = attribution.utm_content ?? "";
  if (usesServiceGroupClickProof(service, campaign, content)) {
    return attribution.landing_page === `/${service}` ? service === MINI_CENTRAL_SERVICE ? "mini_central" : "landing_ads" : null;
  }
  if (campaign === MATTRESS_PILOT.campaign) {
    return service === MATTRESS_PILOT.service && content === MATTRESS_PILOT.creative &&
      attribution.landing_page === `/${MATTRESS_PILOT.service}` ? "mattress" : null;
  }
  if (campaign === PROPERTY_CLEANING_CAMPAIGN) {
    if (usesPropertyClickProof(service)) {
      return /^[0-9]{1,20}$/.test(content) && attribution.landing_page === `/${service}` ? "property_cleaning" : null;
    }
    const expectedService = propertyCleaningCreatives.get(content);
    return expectedService && service === expectedService && attribution.landing_page === `/${expectedService}`
      ? "property_cleaning" : null;
  }
  if (service === MINI_CENTRAL_SERVICE) {
    return campaign === MINI_CENTRAL_CAMPAIGN && miniCentralCreatives.has(content) ? "mini_central" : null;
  }
  if (landingCreativeMatchesService(service, content) &&
      campaign === (service === "sofa-cleaning" ? SOFA_CAMPAIGN : WHATSAPP_PILOT.campaign) &&
      attribution.landing_page === `/${service}`) {
    return "landing_ads";
  }
  if (service !== WHATSAPP_PILOT.service || campaign !== WHATSAPP_PILOT.campaign) return null;
  if (content === TEL_AVIV_CREATIVE && attribution.landing_page === TEL_AVIV_LANDING) return "tel_aviv";
  if (content === WHATSAPP_PILOT.content) return "original_ac";
  return wallAcPilotContents.has(content) ? "wall_wash" : null;
}

export function isWhatsAppPilotAttribution(service: unknown, attribution: MarketingAttribution): service is string {
  return getWhatsAppPilotCohort(service, attribution) !== null;
}

export function getWhatsAppPilotHref(service: unknown, attribution: MarketingAttribution) {
  if (typeof service !== "string" || !isWhatsAppPilotAttribution(proofServiceForNavigation(service, attribution), attribution)) return null;
  return `/api/whatsapp/pilot?service=${encodeURIComponent(service)}`;
}

export async function buildWhatsAppPilotMessage({
  enabled, service, attribution, consent, humanMessage, requestToken, onGate,
}: {
  enabled: boolean;
  service: unknown;
  attribution: MarketingAttribution;
  consent: string | undefined;
  humanMessage: string;
  requestToken: (attribution: MarketingAttribution, snapshot: ConsentSnapshot) => Promise<string | null>;
  onGate?: (gate: WhatsAppPilotGate, cohort: WhatsAppPilotCohort | null) => void;
}) {
  const cohort = getWhatsAppPilotCohort(service, attribution);
  if (!cohort) {
    onGate?.("campaign_not_approved", null);
    return humanMessage;
  }
  if (!enabled) {
    onGate?.("pilot_closed_or_disabled", cohort);
    return humanMessage;
  }
  // A UTM label is a cohort marker, never proof that a Google click occurred.
  // Initial pilot requires a present GCLID; its real validity is checked by Google.
  if (!attribution.gclid || !/^[A-Za-z0-9_-]{1,220}$/.test(attribution.gclid)) {
    onGate?.("gclid_missing_or_invalid", cohort);
    return humanMessage;
  }
  const snapshot = buildConsentSnapshotFromCookie(consent);
  if (!snapshot) {
    onGate?.("consent_unavailable", cohort);
    return humanMessage;
  }
  onGate?.("eligible", cohort);
  try {
    const marketingAttribution = { ...attribution, google_ads_campaign_id: attribution.utm_campaign };
    const token = await requestToken(marketingAttribution, snapshot);
    return token ? appendWhatsAppAttributionMarker(humanMessage, token) : humanMessage;
  } catch {
    return humanMessage;
  }
}

// A generic CTA can use the consented paid landing only to request independent
// ClickView proof. Never change the customer's message or infer a service from text.
export function proofServiceForNavigation(requested: string, attribution: MarketingAttribution) {
  if (requested !== "general") return requested;
  const landing = attribution.landing_page?.slice(1);
  if (!landing || attribution.landing_page !== "/" + landing ||
      !(usesPropertyClickProof(landing) || usesServiceGroupClickProof(landing, attribution.utm_campaign, attribution.utm_content)) ||
      !isWhatsAppPilotAttribution(landing, attribution)) return requested;
  return landing;
}
