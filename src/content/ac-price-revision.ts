import { acDuctPricingNotice, miniCentralStartingPrice, wallAcMultipleQuote, wallAcStartingPrice } from "./local-ac-prices";
import { alignSofaPriceCopy } from "./upholstery-prices";

export const homeAcPriceSummary = `${wallAcMultipleQuote} ניקוי מיני מרכזי ${miniCentralStartingPrice}, כולל מע״מ ובכפוף לבדיקה.`;
// Only the identified wall-AC package changes. A sofa at 299 must survive on the same page.
// Migrate the earlier flat-rate preview only on a literal match.
const flatWallOffer = "ניקוי מזגנים עיליים ב־199 ₪ ליחידה בהזמנת שני מזגנים ומעלה באותו ביקור. 398 ₪ לשניים, כולל מע״מ. המועד כפוף לאישור הצוות.";
const flatWallStarting = /ב־199 ₪ ליחידה בהזמנת שני מזגנים עיליים ומעלה באותו ביקור(?!, עם הנחת כמות ל־4–8 מזגנים)/g;
const oldWallPackage = /ב־299\s*₪ למזגן אחד, 399\s*₪ לשניים ו־749\s*₪ לארבעה באותו ביקור/g;
const oldWallBundle = /באותו ביקור, ניקוי 2 מזגנים עיליים ב־399\s*₪ וניקוי 4 מזגנים עיליים ב־749\s*₪, כולל מע״מ\.?/g;
const oldCityQuote = /מזגן עילי אחד ב־299\s*₪ או שניים ב־399\s*₪ באותו ביקור, כולל מע״מ/g;
const oldWallHeadline = /מזגן עילי(?: אחד)? (?:החל מ־|ב־)?299\s*₪|(?:2|שני) מזגנים עיליים ב־399\s*₪/g;
const previousWallPrice = /ב־300\s*₪ למזגן אחד, או (?:199|200)\s*₪ ליחידה בהזמנת שניים ומעלה באותו ביקור/g;
const previousWallMultiple = /בהזמנת שני מזגנים עיליים ומעלה באותו ביקור, המחיר הוא (?:199|200)\s*₪ לכל מזגן\./g;
const legacyWall = /(?<![\d,])(?:199|249)\s*(?:₪|ש[״"׳']?ח)(?!\d)/;
const legacyMini = /(?<!\d)(?:450|550)\s*(?:₪|ש[״"׳']?ח)(?!\d)/;
const legacyBundle = /(?<![\d,])(?:398|700)\s*(?:₪|ש[״"׳']?ח)(?!\d)/;
const legacyDuct = /(?:תעל[ו]?[תה].{0,80}(?:100|150|250)|(?:100|150|250)\s*(?:₪|ש[״"׳']?ח).{0,45}תעל[ו]?[תה])/;

export function alignAcPriceCopy(value: string, scope: "home" | "wall" | "mini" | "guide"): string {
  if (value === wallAcMultipleQuote || value === wallAcStartingPrice) return value;
  if (scope !== "mini") {
    value = value.replaceAll(flatWallOffer, wallAcMultipleQuote)
      .replace(flatWallStarting, wallAcStartingPrice)
      .replace(oldWallPackage, wallAcStartingPrice)
      .replace(oldCityQuote, wallAcMultipleQuote).replace(oldWallBundle, wallAcMultipleQuote)
      .replace(oldWallHeadline, `מזגנים עיליים ${wallAcStartingPrice}, כולל מע״מ`);
    value = value.replace(previousWallPrice, wallAcStartingPrice).replace(previousWallMultiple, wallAcMultipleQuote);
  }
  if (scope === "home") value = alignSofaPriceCopy(value);
  value = value.replace(/מיני[־– -]מרכזי\s+(?:החל מ[־– -]?\s*|ב[־– -]?)?600\s*₪/g, `מיני מרכזי ${miniCentralStartingPrice}`);
  value = value.replace(/((?:מזגן עילי|מזגנים עיליים|ניקוי מזגנים)\s+)החל מ[־–-]?\s*250\s*₪/g, "$1" + wallAcStartingPrice);
  value = value.replace("היקף ניקוי התעלות והמחיר נקבעים לאחר בדיקת גישה ומוסכמים לפני התיאום.", acDuctPricingNotice);
  if (scope === "home") {
    return value
      .replace(/מזגן עד 2 כ[״"]ס[: ]+199\s*₪,? מעל 2 כ[״"]ס[: ]+249\s*₪/g, `מזגן עילי ${wallAcStartingPrice}`)
      .replace(/מזגן (?:עד 2 כ[״"]ס|עילי(?: בכל הספק)?)(?: ב־|: | )199\s*₪(?! ליחידה בהזמנת)/g, `מזגן עילי ${wallAcStartingPrice}`)
      .replace(/מיני מרכזי(?: ב־|: | )(?:450|550)\s*₪(?:,? ותעלות בתוספת 250\s*₪ לכל התעלות יחד)?/g, `מיני מרכזי ${miniCentralStartingPrice}`)
      .replace(/(?:אפשר להזמין )?ניקוי תעלות בתוספת (?:100|150|250)\s*₪[^.]*\.?/g, acDuctPricingNotice);
  }
  // A guaranteed pair price in the new wall offer is not a legacy duct package.
  const legacyCopy = value.replaceAll(wallAcMultipleQuote, "").replaceAll(wallAcStartingPrice, "");
  if (legacyBundle.test(legacyCopy)) return scope === "wall" ? wallAcMultipleQuote : acDuctPricingNotice;
  if (legacyDuct.test(legacyCopy)) return acDuctPricingNotice;
  if (legacyWall.test(legacyCopy) && legacyMini.test(legacyCopy)) return homeAcPriceSummary;
  if (legacyWall.test(legacyCopy)) return wallAcMultipleQuote;
  if (legacyMini.test(legacyCopy)) return `ניקוי מזגן מיני מרכזי ${miniCentralStartingPrice}, כולל מע״מ ובכפוף לבדיקת גישה.`;
  return value;
}

// A price projection must leave messaging templates, destinations, consent and media references intact.
const protectedFields = new Set(["message", "whatsappMessage", "whatsappText", "whatsappHref", "target", "href", "url",
  "consent", "attribution", "media", "alt", "mediaAlt", "altText"]);
function mapPriceCopy<T>(value: T, align: (copy: string) => string): T {
  function visit(item: unknown): unknown {
    if (typeof item === "string") return align(item);
    if (Array.isArray(item)) return item.map(visit);
    if (item && typeof item === "object") return Object.fromEntries(
      Object.entries(item).map(([key, entry]) => [key, protectedFields.has(key) ? entry : visit(entry)]),
    );
    return item;
  }
  return visit(value) as T;
}

export function applyAcPriceRevision<T>(value: T, scope: "home" | "wall" | "mini" | "guide" = "home"): T {
  return mapPriceCopy(value, copy => alignAcPriceCopy(copy, scope));
}

export function applySofaPriceRevision<T>(value: T): T {
  return mapPriceCopy(value, alignSofaPriceCopy);
}

export function isUnalignedAcOffer(value: unknown): boolean {
  const raw = JSON.stringify(value) ?? "";
  if (!/מזג[נן]|מיני מרכזי|air-conditioner-cleaning/.test(raw)) return false;
  const wall = /מזגן עילי|מזגנים עיליים|מזגנים|מזגן(?! מיני מרכזי| קסטה)|(?:^|["/:])air-conditioner-cleaning/.test(raw);
  const copy = raw.replaceAll(wallAcMultipleQuote, "").replaceAll(wallAcStartingPrice, "");
  // A detached numeric banner (including a string-valued CMS price) has no adjacent minimum.
  // Suppress it until a verified wall offer is rendered as a single piece of copy.
  if (wall && (/"(?:currentPrice|oldPrice)":"?(?:199|249|299|300|398|399)(?:\.0+)?"?(?=[,}])/.test(copy) ||
      /מזגן (?:עילי )?אחד|299\s*₪ למזגן|מזג(?:ן|נים)(?: עילי| עיליים)?[^.\u0022]{0,24}(?:299|399)\s*₪|(?:2|שני) מזגנים עיליים ב־399\s*₪/.test(copy))) return true;
  return (legacyWall.test(copy) || legacyMini.test(copy) || legacyBundle.test(copy) ||
      legacyDuct.test(copy) || /"(?:currentPrice|regularPrice|startingPrice)":"?(?:249|398|450|550|700)"?(?=[,}])/.test(copy) ||
      (!raw.includes(wallAcMultipleQuote) && /"(?:currentPrice|regularPrice|startingPrice)":"?199"?(?=[,}])/.test(copy)) ||
      /מחיר קבוע|בכל הספק|הנחת כמות|ללא עלות|תוספת חניה/.test(copy));
}
