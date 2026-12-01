export const localAcPrices = {
  visit: { service: "ביקור ובדיקת מזגן", amount: 250 },
  basic: { service: "ניקוי בסיסי למזגן עילי", amount: 300 },
  deep: { service: "ניקוי עמוק למזגן עילי", amount: 300 },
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

export const wallAcMultiUnitPrice = 200;
export const wallAcStartingPrice = `ב־${localAcPrices.basic.amount} ₪ למזגן אחד, או ${wallAcMultiUnitPrice} ₪ ליחידה בהזמנת שניים ומעלה באותו ביקור`;
export const miniCentralStartingPrice = formatLocalAcPrice(localAcPrices.miniCentral.amount);
export const acDuctCleaningPrice = 120;
export const acDuctPricingNotice = `ניקוי תעלות הוא תוספת בעלות ${acDuctCleaningPrice} ₪ לתעלה. במהלך הביקור נבדוק אם התעלות דורשות ניקוי ואם אפשר לגשת אליהן. נאשר איתכם את מספר התעלות ואת הסכום הכולל לפני הניקוי.`;
