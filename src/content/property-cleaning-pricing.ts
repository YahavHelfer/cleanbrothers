import { propertyCleaningServices } from "./property-cleaning-services.ts";

// VAT-inclusive consumer prices. Minimums already reflect the revised opening prices.
// Use the original span only to retain the established size/condition steps and ceilings.
const openingBandExtension = 300;
export const propertyCleaningPrices = [
  { rooms: 2, typicalArea: 55, before: [1190, 1990], contractor: [1290, 2190], after: [1490, 2390] },
  { rooms: 3, typicalArea: 75, before: [1390, 2290], contractor: [1590, 2490], after: [1790, 2790] },
  { rooms: 4, typicalArea: 95, before: [1690, 2790], contractor: [1990, 3090], after: [2190, 3390] },
  { rooms: 5, typicalArea: 115, before: [2090, 3190], contractor: [2390, 3690], after: [2690, 3990] },
  { rooms: 6, typicalArea: 140, before: [2590, 3790], contractor: [2890, 4290], after: [3190, 4790] },
] as const;

// Internal indicative reference only: never display as an automatic quote.
export const propertyPersonalQuoteReference = [
  { rooms: 1, before: [990, 1690], contractor: [1090, 1790], after: [1290, 2090] },
  { rooms: 7, before: [3090, 4490], contractor: [3490, 4990], after: [3890, 5590] },
  { rooms: 8, before: [3590, 5190], contractor: [3990, 5790], after: [4590, 6490] },
] as const;

const smallAreaFactor = 0.85;
export const maxOpeningArea = Math.ceil(propertyCleaningPrices[0].typicalArea * smallAreaFactor) - 1;
export const personalQuote = "הצעת מחיר אישית";
export const propertyConditions = [
  { id: "light", label: "לכלוך קל" },
  { id: "standard", label: "אבק ולכלוך רגילים" },
  { id: "heavy", label: "הרבה אבק או שאריות צבע ובנייה" },
] as const;

type PropertyService = (typeof propertyCleaningServices)[number];
type PropertyPriceRow = (typeof propertyCleaningPrices)[number];
type PropertyRooms = `${(typeof propertyCleaningPrices)[number]["rooms"]}` | "house" | "other";
const roomLabels = { house: "בית פרטי או פנטהאוז", other: "חדר אחד או 7 חדרים ומעלה" };
const priceFormat = new Intl.NumberFormat("he-IL");

export function formatPropertyPrice([min, max]: readonly [number, number]) {
  return `${priceFormat.format(min)}–${priceFormat.format(max)}`;
}

export function getPropertyPriceBand(row: PropertyPriceRow, serviceId: PropertyService["id"]) {
  return serviceId === "after_renovation" ? row.after : serviceId === "contractor_apartment" ? row.contractor : row.before;
}

export function formatPropertyStartingPrice(serviceId: PropertyService["id"]) {
  const [minimum] = getPropertyPriceBand(propertyCleaningPrices[0], serviceId);
  return `דירת 2 חדרים החל מ־${priceFormat.format(minimum)} ₪ כולל מע״מ`;
}

export function parsePropertyEstimate(value: unknown) {
  if (typeof value !== "string" || value.length > 64) return null;
  const [serviceId, rooms, areaValue, conditionId, ...extra] = value.split(":");
  const service = propertyCleaningServices.find(item => item.id === serviceId);
  const row = propertyCleaningPrices.find(item => String(item.rooms) === rooms);
  const condition = propertyConditions.find(item => item.id === conditionId);
  if (!service || !condition || extra.length || !/^[1-9]\d{0,3}$/.test(areaValue ?? "") ||
      (!row && rooms !== "house" && rooms !== "other")) return null;

  return { service, rooms: rooms as PropertyRooms, area: Number(areaValue), condition: condition.id };
}

export type PropertyEstimate = NonNullable<ReturnType<typeof parsePropertyEstimate>>;
export const propertyEstimateApplyEvent = "property-estimate-apply";

export function getPropertyEstimateRange({ service, rooms, area, condition }: PropertyEstimate): [number, number] | null {
  const row = propertyCleaningPrices.find(item => String(item.rooms) === rooms);
  if (!row || area > row.typicalArea * 1.5) return null;

  const [min, max] = getPropertyPriceBand(row, service.id);
  const areaWeight = area < row.typicalArea * smallAreaFactor ? 0 : area > row.typicalArea * 1.15 ? 1 : 0.5;
  const conditionWeight = condition === "heavy" ? 1 : condition === "light" ? 0 : 0.5;
  const stepSpan = max - (min + openingBandExtension);
  const offset = Math.round(stepSpan * (areaWeight + conditionWeight) * 0.2 / 50) * 50;
  const width = Math.round(stepSpan * 0.6 / 50) * 50;
  const ceiling = Math.min(max, max - stepSpan + offset + width);
  return [min + offset, ceiling];
}

// This copy is recognized exactly by CRM lead attribution. Keep wire text stable.
export function getPropertyEstimateSummary(estimate: PropertyEstimate) {
  const { service, rooms, area, condition } = estimate;
  const roomsLabel = rooms === "house" || rooms === "other" ? roomLabels[rooms] : `${rooms} חדרים`;
  const conditionLabel = propertyConditions.find(item => item.id === condition)?.label;
  const range = getPropertyEstimateRange(estimate);
  const result = range ? `${formatPropertyPrice(range)} ₪ (מחיר לצרכן, הערכה ללא התחייבות)` : personalQuote;
  return `פרטי מחשבון הניקיון: ${service.label}, ${roomsLabel}, ${area} מ״ר, ${conditionLabel}. תוצאה: ${result}. ניקיון פנים הדירה; חלונות, מסילות, תריסים נגישים ופנים ארונות ריקים לפי ההיקף המוסכם. חריגים, פוליש ושטחי חוץ בתמחור נפרד.`;
}

export function getPropertyEstimateWhatsAppMessage(estimate: PropertyEstimate) {
  return `${estimate.service.whatsapp}\n${getPropertyEstimateSummary(estimate)}`;
}

export function isPropertyCleaningKey(key: unknown): key is PropertyService["key"] {
  return propertyCleaningServices.some(service => service.key === key);
}
