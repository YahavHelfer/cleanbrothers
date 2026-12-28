import { contactFunnelService } from "./contact-funnel-service";

export async function recordContactStages(service: string, channel: "site" | "website_whatsapp", stages: string[]) {
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!secret || process.env.VERCEL_ENV !== "production") return;
  try {
    await fetch("https://cleanbrothers-crm.vercel.app/api/integrations/contact-stages", {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(2000),
      headers:{"Content-Type":"application/json","x-webhook-secret":secret},
      body:JSON.stringify({service:contactFunnelService(service) ?? "unknown",channel,stages}),
    });
  } catch { /* A reporting failure must never interrupt a customer. */ }
}
