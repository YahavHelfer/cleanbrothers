const funnelServices = new Set([
  "air-conditioner-cleaning", "mini-central-air-conditioner-cleaning", "sofa-cleaning",
  "after-renovation-cleaning", "before-occupancy-cleaning", "contractor-apartment-cleaning",
]);

// These categories belong only to aggregate counters. Keep the original
// service for the lead, campaign evidence and contact destination.
export function contactFunnelService(service: string) {
  if (service === "business-ac-cleaning" || service === "cassette-air-conditioner-cleaning") return "air-conditioner-cleaning";
  return funnelServices.has(service) ? service : null;
}
