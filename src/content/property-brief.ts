import { propertyCleaningPrices, formatPropertyPrice, getPropertyPriceBand, personalQuote } from "./property-cleaning-pricing.ts";
import { propertyCleaningServices, type PropertyCleaningKey } from "./property-cleaning-services.ts";

export type Answers = Record<string, number>;
export function questions(service: PropertyCleaningKey, answers: Answers) {
  const items = [
    service === "contractor-apartment-cleaning"
      ? ["units", "כמה דירות קיבלתם מהקבלן?", "מספר דירות", "דירה אחת", "2–5 דירות", "6 ומעלה"]
      : service === "after-renovation-cleaning"
        ? ["work", "מה שיפצתם?", "שיפוץ", "כל הבית", "חלק מהבית", "צביעה בלבד"]
        : ["move", "מתי אתם עוברים?", "מועד מעבר", "השבוע", "החודש", "בהמשך", "טרם נקבע"],
    ["furniture", "יש רהיטים בנכס?", "ריהוט", "הנכס ריק", "מרוהט חלקית", "מרוהט"],
    ["type", "איזה נכס מנקים?", "סוג הנכס", "דירה", "בית פרטי", "קוטג׳", "דופלקס", "טריפלקס", "פנטהאוז"],
    ...(answers.type === 0 ? [] : [["levels", "כמה מפלסים יש בנכס?", "מפלסים", "אחד", "שניים", "שלושה", "ארבעה ומעלה"]]),
    ["rooms", "כמה חדרים יש בנכס?", "חדרים כולל סלון", "1", "2", "3", "4", "5", "6", "7 ומעלה"],
    ["area", "מה שטח הפנים המשוער?", "שטח", "עד 50 מ״ר", "51–100 מ״ר", "101–130 מ״ר", "131–160 מ״ר", "161–200 מ״ר", "מעל 200 מ״ר", "לא ידוע"],
    ["outside", "לנקות גם מרפסת או חצר מרוצפת?", "שטח חוץ", "אין צורך", "עד 20 מ״ר", "21–50 מ״ר", "51–100 מ״ר", "מעל 100 מ״ר"],
    ["region", "באיזה אזור נמצא הנכס?", "אזור", "גוש דן", "השרון", "השפלה", "אזור אחר"],
  ];
  return items.map(([id, title, label, ...choices]) => ({ id, title, label, choices }));
}

// Only fixed choice indices may cross the attribution redirect.
export function briefPrice(service: PropertyCleaningKey, a: Answers) {
  const page = propertyCleaningServices.find(x => x.key === service);
  const row = propertyCleaningPrices.find(r => r.rooms === a.rooms + 1);
  if (!page || !row || a.type !== 0 || (service === "contractor-apartment-cleaning" && a.units !== 0)) return personalQuote;
  const lower = [1,51,101,131,161,201,1][a.area];
  const upper = [50,100,130,160,200,Infinity,Infinity][a.area];
  if (!lower || lower > row.typicalArea * 1.5 || a.area === 5) return personalQuote;
  const band = getPropertyPriceBand(row, page.id);
  return formatPropertyPrice(band) + " ₪ (מחיר לצרכן)" +
    (upper > row.typicalArea * 1.5 ? " עד " + Math.floor(row.typicalArea * 1.5) + " מ״ר" : "");
}

export const scope = "הערכה לניקיון פנים הדירה לפי מספר חדרים. המחיר תלוי בשטח ובמצב הנכס. חלונות, מסילות, תריסים נגישים ופנים ארונות ריקים לפי ההיקף המוסכם. חריגים, פוליש ושטחי חוץ בתמחור נפרד.";

export const packages = ["בסיסי · ניקיון פנים הדירה","יסודי · פנים הדירה וחלונות","פרימיום · פנים הדירה, חלונות ופנים ארונות"];
export const extras = ["פוליש לרצפה","ניקוי מזגנים","ניקוי ספות","שטיפה בלחץ בשטח החוץ"];
export function briefMessage(service: unknown, code: string | null) {
  const page = propertyCleaningServices.find(item => item.key === service);
  if (!page || !code || !/^[0-9]{7,8}(?:~20[0-9]{2}-[0-9]{2}-[0-9]{2})?(?:![0-2][01]{4})?$/.test(code)) return null;
  const [base,options] = code.split("!");
  const [digits, date] = base.split("~");
  if (date && (!Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)) return null;
  code = digits;
  const a: Answers = {};
  const steps = questions(page.key, { type: Number(code[2]) });
  if (steps.length !== code.length) return null;
  const lines: string[] = [page.whatsapp, "סיכום שאלון ניקיון הבית"];
  for (const [i, step] of steps.entries()) {
    const value = step.choices[Number(code[i])];
    if (!value) return null;
    a[step.id] = Number(code[i]);
    lines.push(step.label + ": " + value);
  }
  const price = briefPrice(page.key,a);
  lines.push(price);
  if (price !== personalQuote) lines.push(scope);
  if (options) {
    lines.push("חבילה לתמחור: " + packages[Number(options[0])]);
    const selected = extras.filter((_,i)=>options[i+1]==="1");
    if (selected.length) lines.push("תוספות לתמחור נפרד: " + selected.join(", "));
  }
  if (date) lines.push("מועד מבוקש לאישור הצוות: " + date.split("-").reverse().join("/"));
  return lines.join("\n");
}
