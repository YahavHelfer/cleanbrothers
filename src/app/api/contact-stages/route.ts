import { getWhatsAppPilotHref } from "@/lib/whatsapp-measurement-pilot";
import { after, NextRequest } from "next/server";
import { isSiteReview } from "@/lib/site-review";
import { recordContactStages } from "@/lib/contact-stages";
import { readWhatsAppAttributionCookie } from "@/lib/whatsapp-redirect";

export function POST(request: NextRequest) {
  if (isSiteReview() || request.headers.get("origin") !== request.nextUrl.origin ||
    request.cookies.get("cb_analytics_consent")?.value !== "accepted") return new Response(null,{status:204});
  const stage=request.nextUrl.searchParams.get("stage");
  if(stage!==null){
    const service=request.nextUrl.searchParams.get("service")??"";
    if((["page_view","wa_click","brief_start","brief_finish"].includes(stage) || /^(seen|answered)_(units|work|move|furniture|type|levels|rooms|area|outside|region)$/.test(stage)) && /^(?:air-conditioner|mini-central-air-conditioner|sofa|after-renovation|before-occupancy|contractor-apartment)-cleaning$/.test(service)){
      after(()=>recordContactStages(service,"site",[stage]));
    }
    return new Response(null,{status:204});
  }
  const attribution = readWhatsAppAttributionCookie(request.cookies.get("cb_current_click")?.value ?? request.cookies.get("cb_first_touch_attribution")?.value);
  const direct = request.nextUrl.searchParams.get("direct");
  if (direct !== null) {
    const available = Boolean(attribution.gclid || attribution.gbraid || attribution.wbraid || attribution.utm_campaign);
    const route = getWhatsAppPilotHref(direct, attribution);
    const reason = !available ? "missing_attribution"
      : !attribution.gclid ? (attribution.gbraid || attribution.wbraid ? "braid_only" : "no_gclid")
      : !attribution.utm_campaign ? "no_campaign"
      : attribution.utm_source !== "google" || attribution.utm_medium !== "cpc" ? "source_medium"
      : !attribution.utm_content ? "no_creative"
      : route ? "client_route_missed"
      : attribution.landing_page !== "/" + direct ? "landing_service_mismatch" : "cohort_mismatch";
    console.info(JSON.stringify({ event: "whatsapp_direct_exit", at: new Date().toISOString(),
      reason, stage:"navigation", token_request:"not_attempted" }));
    const stages = available ? ["redirect_without_token","marketing_available",
      !attribution.gclid ? "gclid_missing_or_invalid" : "campaign_not_approved"]
      : ["redirect_without_token","missing_attribution"];
    after(() => recordContactStages(direct, "website_whatsapp", stages));
    return new Response(null,{status:204});
  }
  if (attribution.gclid || attribution.gbraid || attribution.wbraid || attribution.utm_campaign) {
    const service = attribution.landing_page?.replace(/^\//,"") ?? "unknown";
    after(() => recordContactStages(service,"site",["parameters_after_consent"]));
  }
  return new Response(null,{status:204});
}
