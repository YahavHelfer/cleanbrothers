import { buildConsentSnapshotFromCookie } from "@/lib/consent";
import { appendWhatsAppAttributionMarker } from "@/lib/whatsapp-attribution";
import { miniKey,miniMessage } from "@/lib/mini-message";
import { briefMessage } from "@/content/property-brief";
import { recordContactStages } from "@/lib/contact-stages";
import { getPropertyEstimateWhatsAppMessage, isPropertyCleaningKey, parsePropertyEstimate } from "@/content/property-cleaning-pricing";
import { after, NextRequest, NextResponse } from "next/server";
import { isSiteReview } from "@/lib/site-review";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { getWhatsAppNavigationMessage, isWhatsAppService } from "@/lib/whatsapp-messages";
import { readWhatsAppAttributionCookie } from "@/lib/whatsapp-redirect";
import { requestWhatsAppAttributionToken, type WhatsAppTokenRequestOutcome } from "@/lib/whatsapp-attribution-request";
import {
  proofServiceForNavigation, buildWhatsAppPilotMessage, isWhatsAppPilotWindowOpen, usesPropertyClickProof, usesServiceGroupClickProof, type WhatsAppPilotCohort, type WhatsAppPilotGate,
} from "@/lib/whatsapp-measurement-pilot";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // The review environment must never issue a token in the live CRM.
  if (isSiteReview()) return new Response("סביבת תצוגה — פתיחת WhatsApp מושבתת.", { status: 403 });
  const requested = request.nextUrl.searchParams.get("service");
  const service = isWhatsAppService(requested) ? requested : "general";
  const attribution = readWhatsAppAttributionCookie(request.cookies.get("cb_current_click")?.value ?? request.cookies.get("cb_first_touch_attribution")?.value);
  const estimate = isPropertyCleaningKey(service) ? parsePropertyEstimate(request.nextUrl.searchParams.get("estimate")) : null;
  const mini = service===miniKey ? miniMessage(request.nextUrl.searchParams.get("mini")) : null;
  const humanMessage = mini ?? (estimate
    ? getPropertyEstimateWhatsAppMessage(estimate)
    : briefMessage(service, request.nextUrl.searchParams.get("brief")) ?? getWhatsAppNavigationMessage(service, attribution));
  const proofService = proofServiceForNavigation(service, attribution);
  const consent = request.cookies.get("cb_analytics_consent")?.value;
  const speculative = [request.headers.get("sec-purpose"), request.headers.get("purpose")]
    .some((header) => header && /\b(?:prefetch|prerender)\b/i.test(header));
  const isNavigation = request.method === "GET" && !speculative;
  const observe = isNavigation && consent === "accepted";
  // A reference links an inbound message to a visit. Only the CRM's independent
  // ClickView lookup can attach verified campaign evidence.
  if(request.nextUrl.searchParams.get("site")==="1"){
    const snapshot=buildConsentSnapshotFromCookie(consent);
    let text=humanMessage;
    if(observe && snapshot && request.headers.get("sec-fetch-site")!=="cross-site"){
      const landing=attribution.landing_page;
      const validPath=landing && /^\/[a-zA-Z0-9_%./-]{0,499}$/.test(landing);
      const click=!!attribution.gclid && /^[a-zA-Z0-9_-]{1,220}$/.test(attribution.gclid);
      const stages:string[]=["issue_requested"];
      const token=await requestWhatsAppAttributionToken({
        endpoint:new URL("https://cleanbrothers-crm.vercel.app/api/integrations/whatsapp/attribution"),
        secret:process.env.CRM_WEBHOOK_SECRET,consentSnapshot:snapshot,timeoutMs:2000,
        marketingAttribution:click && validPath ? attribution : {landing_page:validPath?landing:"/"},
        requireClickProof:click && !!validPath,acceptPendingProof:true,
        onOutcome:outcome=>{if(outcome!=="issued")stages.push(outcome)}
      });
      if(token)text=appendWhatsAppAttributionMarker(text,token);
      stages.push(token?"redirect_with_token":"redirect_without_token");
      stages.push(!validPath?"missing_attribution":click?"marketing_available":"gclid_missing_or_invalid");
      after(()=>recordContactStages(service,"website_whatsapp",stages));
    }
    const redirect=NextResponse.redirect(buildDirectWhatsAppLink(text),307);
    redirect.headers.set("Cache-Control","private, no-store");
    redirect.headers.set("Referrer-Policy","no-referrer");
    redirect.headers.set("X-Robots-Tag","noindex, nofollow");
    return redirect;
  }
  const observation: {
    gate: WhatsAppPilotGate | null;
    cohort: WhatsAppPilotCohort | null;
    token_request: WhatsAppTokenRequestOutcome | "not_attempted";
  } = { gate: null, cohort: null, token_request: "not_attempted" };
  const message = await buildWhatsAppPilotMessage({
    enabled: isNavigation && isWhatsAppPilotWindowOpen(process.env, Date.now(), proofService, attribution.utm_content, attribution.utm_campaign),
    service: proofService, attribution, humanMessage,
    consent,
    onGate: observe ? (gate, cohort) => {
      observation.gate = gate;
      observation.cohort = cohort;
    } : undefined,
    requestToken: (marketingAttribution, consentSnapshot) => requestWhatsAppAttributionToken({
      endpoint: new URL("https://cleanbrothers-crm.vercel.app/api/integrations/whatsapp/attribution"),
      secret: process.env.CRM_WEBHOOK_SECRET,
      marketingAttribution, consentSnapshot, timeoutMs: 800,
      requireClickProof: usesPropertyClickProof(proofService) || usesServiceGroupClickProof(proofService, attribution.utm_campaign, attribution.utm_content),
      acceptPendingProof: process.env.WHATSAPP_ADS_DEFERRED_PROOF === "1",
      onOutcome: observe ? (outcome) => { observation.token_request = outcome; } : undefined,
    }),
  });
  const response = NextResponse.redirect(buildDirectWhatsAppLink(message), 307);
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (observe && observation.gate && observation.gate !== "consent_unavailable") {
    try {
      // One category-only record for this request. Never log the URL or response Location.
      console.info(JSON.stringify({ event: "whatsapp_pilot_v1", at: new Date().toISOString(), generic_landing: proofService !== service, blocker: observation.gate !== "campaign_not_approved" ? observation.gate : !attribution.utm_campaign ? "campaign_missing" : attribution.utm_source !== "google" || attribution.utm_medium !== "cpc" ? "source_medium" : !attribution.utm_content ? "creative_missing" : attribution.landing_page !== "/" + proofService ? "landing_service_mismatch" : "cohort_mismatch", ...observation, redirect: "issued" }));
    } catch {
      // The redirect must still be returned if the log sink fails.
    }
  }
  if (isNavigation && observe) {
    const stages = [observation.token_request === "issued" ? "redirect_with_token" : "redirect_without_token"];
    if (attribution.gclid || attribution.utm_campaign) stages.push("marketing_available");
    if (observation.token_request !== "not_attempted") stages.push("issue_requested");
    if (observation.token_request !== "issued" && observation.token_request !== "not_attempted") stages.push(observation.token_request);
    else if (observation.gate && observation.gate !== "eligible") stages.push(observation.gate);
    after(() => recordContactStages(proofService, "website_whatsapp", stages));
  }
  return response;
}
