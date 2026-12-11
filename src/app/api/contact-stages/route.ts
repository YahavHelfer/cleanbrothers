import { after, NextRequest } from "next/server";
import { isSiteReview } from "@/lib/site-review";
import { recordContactStages } from "@/lib/contact-stages";
import { readWhatsAppAttributionCookie } from "@/lib/whatsapp-redirect";

export function POST(request: NextRequest) {
  if (isSiteReview() || request.headers.get("origin") !== request.nextUrl.origin ||
    request.cookies.get("cb_analytics_consent")?.value !== "accepted") return new Response(null,{status:204});
  const attribution = readWhatsAppAttributionCookie(request.cookies.get("cb_first_touch_attribution")?.value);
  const direct = request.nextUrl.searchParams.get("direct");
  if (direct !== null) {
    const available = Boolean(attribution.gclid || attribution.gbraid || attribution.wbraid || attribution.utm_campaign);
    const stages = available ? ["redirect_without_token","marketing_available","campaign_not_approved"]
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
