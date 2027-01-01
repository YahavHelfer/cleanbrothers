import { MINI } from "../lib/mini-price";
// Only the current wall-AC offer. Existing receipts use the stored amount.
export const wallAcOfferUnit = 199;
export const publicWallAcCounts = [2, 3, 4, 5, 6, 7, 8] as const;
export const wallAcPackagePrices = {
  2: 2 * wallAcOfferUnit, 3: 3 * wallAcOfferUnit,
  4: 749, 5: 899, 6: 1049, 7: 1199, 8: 1349,
} as const;

export function wallAcOfferTotal(quantity: number): number | null {
  return Number.isInteger(quantity) && quantity >= 2 && quantity <= 8
    ? wallAcPackagePrices[quantity as keyof typeof wallAcPackagePrices] : null;
}

export const localAcPrices = {
  visit: { service: "ביקור ובדיקת מזגן", amount: 250 },
  basic: { service: "ניקוי בסיסי למזגנים עיליים", amount: wallAcOfferUnit },
  deep: { service: "ניקוי עמוק למזגנים עיליים", amount: wallAcOfferUnit },
  odor: { service: "ניקוי מזגן עם ריח לא נעים", amount: 350 },
  mold: { service: "ניקוי מזגן עם סימני עובש", amount: 400 },
  blower: { service: "ניקוי מאיץ וסוללה פנימית", amount: 450 },
  drainage: { service: "פתיחת סתימה וניקוי תעלת ניקוז", amount: 350 },
  miniCentral: { service: "ניקוי מזגן מיני מרכזי", amount: MINI.unit },
  drip: { service: "ניקוי משולב עם בדיקת טפטוף", amount: 350 },
} as const;

export const localAcPriceTerms = "כל המחירים כוללים מע״מ, הם מחירי פתיחה וכפופים לבדיקה ולסוג העבודה בפועל.";

export function formatLocalAcPrice(amount: number) {
  return `החל מ־${amount} ₪`;
}

export const wallAcMultipleQuote = `${wallAcOfferUnit} ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור. ${wallAcPackagePrices[2]} ₪ לשניים, ול־4–8 מזגנים חבילות מוזלות. כולל מע״מ. המועד כפוף לאישור הצוות.`;
export const wallAcStartingPrice = `ב־${wallAcOfferUnit} ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור, עם הנחת כמות ל־4–8 מזגנים`;
export const miniCentralStartingPrice = `ב־${MINI.unit} ₪ למערכת`;
export const acDuctCleaningPrice = MINI.bundle;
export const acDuctPricingNotice = `ניקוי הפתחים כלול. ניקוי פנימי של עד שש תעלות בסך הכול, רק עם ניקוי המערכת, בתוספת אחת של ${acDuctCleaningPrice} ₪ לכל הביקור כולל מע״מ.`;
