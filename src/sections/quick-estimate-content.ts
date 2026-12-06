import { sofaStartingPrice } from "@/content/upholstery-prices";
// Server-safe editorial copy for the client-side calculator. Pricing formulas,
// option IDs and WhatsApp behavior remain in QuickPriceEstimate.tsx.
export const quickEstimateContent = {
  eyebrow: "הערכת מחיר מהירה",
  title: "בחרו שירות וקבלו הצעת מחיר",
  mobileDescription: "בחרו שירות וסוג פריט, ושלחו תמונה להצעה.",
  description: `בחרו שירות וסוג פריט. מחירי המזגנים והמזרנים לפי הסוג וההיקף, וספות החל מ־${sofaStartingPrice} ₪. המחירים כוללים מע״מ. לשטיחים ולריפודי רכב נותנים הצעה לפי תמונה. מחירי המזגנים הם מחירי פתיחה הכפופים לבדיקה ולהיקף העבודה.`,
};
