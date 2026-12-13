export const sofaStartingPrice = 299;

export function alignSofaPriceCopy(value: string) {
  return value.replace(/((?:ספה|ספות(?: בד)?|ספת בד)(?: בבית הלקוח,?)?\s+(?:(?:מתחיל(?:ה)?\s+ב|החל\s+מ)[־–-]?\s*))300(?=\s*₪)/g, `$1${sofaStartingPrice}`);
}
export const mattressPrices = {
  single: { one: 200, both: 250 },
  double: { one: 300, both: 350 },
  smallDouble: { one: 250, both: 300 },
  youth: 300,
} as const;
