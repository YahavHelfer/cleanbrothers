const services = new Set(["air-conditioner-cleaning","mini-central-air-conditioner-cleaning","sofa-cleaning",
  "after-renovation-cleaning","before-occupancy-cleaning","contractor-apartment-cleaning"]);

export async function recordContactStages(service: string, channel: "site" | "website_whatsapp", stages: string[]) {
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!secret || process.env.VERCEL_ENV !== "production") return;
  try {
    await fetch("https://cleanbrothers-crm.vercel.app/api/integrations/contact-stages", {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(2000),
      headers:{"Content-Type":"application/json","x-webhook-secret":secret},
      body:JSON.stringify({service:services.has(service) ? service : "unknown",channel,stages}),
    });
  } catch { /* A reporting failure must never interrupt a customer. */ }
}
