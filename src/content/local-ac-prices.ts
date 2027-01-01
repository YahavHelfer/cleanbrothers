export const wallAcPackagePrices = {
  1: 299, 2: 399, 3: 598, 4: 749, 5: 899, 6: 1049, 7: 1199, 8: 1349,
} as const;

export const localAcPrices = {
  visit: { service: "ביקור ובדיקת מזגן", amount: 250 },
  basic: { service: "ניקוי בסיסי למזגן עילי", amount: wallAcPackagePrices[1] },
  deep: { service: "ניקוי עמוק למזגן עילי", amount: wallAcPackagePrices[1] },
  odor: { service: "ניקוי מזגן עם ריח לא נעים", amount: 350 },
  mold: { service: "ניקוי מזגן עם סימני עובש", amount: 400 },
  blower: { service: "ניקוי מאיץ וסוללה פנימית", amount: 450 },
  drainage: { service: "פתיחת סתימה וניקוי תעלת ניקוז", amount: 350 },
  miniCentral: { service: "ניקוי מזגן מיני מרכזי", amount: 500 },
  drip: { service: "ניקוי משולב עם בדיקת טפטוף", amount: 350 },
} as const;

export const localAcPriceTerms = "כל המחירים כוללים מע״מ, הם מחירי פתיחה וכפופים לבדיקה ולסוג העבודה בפועל.";

export function formatLocalAcPrice(amount: number) {
  return `החל מ־${amount} ₪`;
}

export const wallAcMultipleQuote = `באותו ביקור, ניקוי 2 מזגנים עיליים ב־${wallAcPackagePrices[2]} ₪ וניקוי 4 מזגנים עיליים ב־${wallAcPackagePrices[4]} ₪, כולל מע״מ.`;
export const wallAcStartingPrice = `ב־${wallAcPackagePrices[1]} ₪ למזגן אחד, ${wallAcPackagePrices[2]} ₪ לשניים ו־${wallAcPackagePrices[4]} ₪ לארבעה באותו ביקור`;
export const miniCentralStartingPrice = formatLocalAcPrice(localAcPrices.miniCentral.amount);
export const acDuctCleaningPrice = 120;
export const acDuctPricingNotice = `ניקוי תעלות הוא תוספת בעלות ${acDuctCleaningPrice} ₪ לתעלה. במהלך הביקור נבדוק אם התעלות דורשות ניקוי ואם אפשר לגשת אליהן. נאשר איתכם את מספר התעלות ואת הסכום הכולל לפני הניקוי.`;

// Transitional release only. The returned server sum must match the verified
// catalog on one side of the switch. Never calculate the final sum for the user.
export function permittedWallAcCount(quantity: number) {
  return Number.isInteger(quantity) && quantity >= 2 && quantity <= 8;
}
export function permittedWallAcTotal(quantity: number, total: unknown) {
  if (!permittedWallAcCount(quantity) || typeof total !== "number") return false;
  const prior = wallAcPackagePrices[quantity as keyof typeof wallAcPackagePrices];
  return total === prior || (quantity <= 3 && total === quantity * 199);
}
