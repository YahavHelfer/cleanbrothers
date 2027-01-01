import { verifyMini,type MiniSnapshot } from "@/lib/mini-price";
import { miniName } from "@/lib/mini-message";
import { briefMessage } from "@/content/property-brief";
import { propertyCleaningServices } from "@/content/property-cleaning-services";
import { sanitizeMarketingAttribution, type MarketingAttribution } from "@/lib/marketing-attribution-shared";
import { getPropertyEstimateSummary, parsePropertyEstimate } from "@/content/property-cleaning-pricing";
import { isSiteReview } from "@/lib/site-review";
import { buildConsentSnapshotFromCookie, CONSENT_COOKIE_NAME, type ConsentSnapshot } from "@/lib/consent";
import { NextRequest, NextResponse } from "next/server";
import {
  isValidContactSubmissionId,
  parseContactLeadOutcome,
} from "@/lib/contact-lead-contract";

const CRM_LEAD_ENDPOINT =
  process.env.CRM_LEAD_ENDPOINT ||
  "https://cleanbrothers-crm.vercel.app/api/integrations/leads/website";
const SUBMISSION_ERROR =
  "אירעה שגיאה בשליחת הפרטים, נסו שוב או צרו קשר בוואטסאפ.";

type ContactLead = {
  full_name: string;
  phone: string;
  service: string;
  city: string;
  message: string;
  referenceId: string;
  miniCentral?:MiniSnapshot;
  briefVideo?:string;
  consentSnapshot?: ConsentSnapshot;
  marketingAttribution?: MarketingAttribution;
};

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  if (isSiteReview()) return NextResponse.json({ error: "סביבת תצוגה: פניות אינן נשלחות." }, { status: 403 });
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "הבקשה אינה תקינה. בדקו את הפרטים ונסו שוב." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "הבקשה אינה תקינה. בדקו את הפרטים ונסו שוב." },
      { status: 400 },
    );
  }

  const data = body as Record<string, unknown>;
  const hasSubmissionId = Object.prototype.hasOwnProperty.call(
    data,
    "submissionId",
  );
  if (hasSubmissionId && !isValidContactSubmissionId(data.submissionId)) {
    return NextResponse.json(
      { error: "הבקשה אינה תקינה. בדקו את הפרטים ונסו שוב." },
      { status: 400 },
    );
  }

  // Legacy clients without submissionId remain accepted. New clients always
  // provide their stable logical-attempt ID and receive no conversion fallback.
  const referenceId = hasSubmissionId
    ? (data.submissionId as string)
    : crypto.randomUUID();
  const marketingAttribution = sanitizeMarketingAttribution(
    data.marketingAttribution,
  );
  const lead: ContactLead = {
    full_name: readString(data.full_name),
    phone: readString(data.phone),
    service: readString(data.service),
    city: readString(data.city),
    message: readString(data.message),
    referenceId,
  };
  if(data.miniCentral!==undefined) {
    if (!hasSubmissionId || lead.service!==miniName || data.propertyBrief!==undefined || data.propertyEstimate!==undefined)
      return NextResponse.json({error:"בחירה לא תקינה"}, {status:400});
    try { lead.miniCentral=verifyMini(data.miniCentral); }
    catch {return NextResponse.json({error:"בדקו את בחירת המערכות ורעננו את המחיר לפני שליחה."},{status:409});}
  }
  if (data.propertyBrief !== undefined) {
    const page=propertyCleaningServices.find(p=>p.id===lead.service);
    const message=briefMessage(page?.key,readString(data.propertyBrief));
    lead.phone=lead.phone.replace(/[ ()-]/g,"").replace(/^\+972/,"0");
    if (!message || !hasSubmissionId || request.headers.get("origin")!==request.nextUrl.origin ||
        !/^(?:0[23489]\d{7}|0[57]\d{8})$/.test(lead.phone) || !lead.city || /[\r\n]/.test(lead.city+lead.full_name)
        || lead.city.length>80 || lead.full_name.length>100)
      return NextResponse.json({error:"בדקו את השם, היישוב ומספר הטלפון ונסו שוב."},{status:400});
    lead.message="בקשת מחיר מהאתר · ממתין להצעת מחיר\nיישוב: "+lead.city+"\n"+message;
    const ext=readString(data.briefVideo);
    if (["mp4","mov","webm"].includes(ext))lead.briefVideo=ext;
  }
  const estimate = parsePropertyEstimate(data.propertyEstimate);
  if (data.propertyBrief===undefined && estimate?.service.id === lead.service) {
    lead.message = [lead.message, getPropertyEstimateSummary(estimate)].filter(Boolean).join("\n");
  }

  const consent = buildConsentSnapshotFromCookie(request.cookies.get(CONSENT_COOKIE_NAME)?.value);
  if (consent && Object.keys(marketingAttribution).length > 0) {
    lead.consentSnapshot = consent;
    lead.marketingAttribution = marketingAttribution;
  }

  if (!lead.full_name || !lead.phone || !lead.service) {
    return NextResponse.json(
      { error: "יש למלא שם מלא, מספר טלפון וסוג שירות." },
      { status: 400 },
    );
  }

  const webhookSecret = process.env.CRM_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("CRM_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: SUBMISSION_ERROR }, { status: 500 });
  }

  try {
    // Keep the CRM secret on the server and forward only validated lead fields.
    const crmResponse = await fetch(CRM_LEAD_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": webhookSecret,
      },
      body: JSON.stringify(lead),
      cache: "no-store",
    });

    if (!crmResponse.ok) {
      console.error(`CRM lead webhook returned ${crmResponse.status}`);
      return NextResponse.json({ error: SUBMISSION_ERROR }, { status: 502 });
    }

    const crmResult = (await crmResponse.json().catch(() => null)) as unknown;
    const outcome = parseContactLeadOutcome(crmResult, referenceId);

    if (!outcome) {
      console.error("CRM lead webhook returned an invalid success payload");
      return NextResponse.json({ error: SUBMISSION_ERROR }, { status: 502 });
    }

    console.info("CRM lead webhook outcome", {
      form: data.propertyBrief === undefined ? "contact" : "brief",
      // Browser diagnostic only. Never authorize tracking or infer dispatch from it.
      analyticsConsentAtSubmit: typeof data.analyticsConsentAtSubmit === "boolean"
        ? data.analyticsConsentAtSubmit : "unknown",
      attribution: !consent ? "no_full_consent_cookie" : !lead.marketingAttribution
        ? "no_context" : marketingAttribution.gclid || marketingAttribution.gbraid || marketingAttribution.wbraid
        ? "click_present" : "context_only",
      status: outcome.status,
      created: outcome.created,
      conversionEligible: outcome.conversionEligible,
    });

    const ticket=(crmResult as {upload?:{path:string,token:string,anon:string}}).upload;
    const upload=lead.briefVideo && ticket?.path===outcome.eventId+"/clip."+lead.briefVideo && ticket.token && ticket.anon
      ? {path:ticket.path,token:ticket.token,anon:ticket.anon}:undefined;
    return NextResponse.json({ success: true, ...outcome,upload },{headers:{"Cache-Control":"no-store"}});
  } catch {
    console.error("Failed to forward contact lead to CRM");
    return NextResponse.json({ error: SUBMISSION_ERROR }, { status: 502 });
  }
}
