// Explicit locality targets in the three active Google Ads campaigns, verified 2026-11-18.
// District and radius targets do not imply service at every address in their boundaries.
const sharedAreas = [
  "ראש העין",
  "פתח תקווה",
  "תל אביב-יפו",
  "רמת גן",
  "גבעתיים",
  "בני ברק",
  "קריית אונו",
  "אור יהודה",
  "יהוד-מונוסון",
  "סביון",
  "מגשימים",
  "שוהם",
  "דרום השרון",
  "הוד השרון",
  "כפר סבא",
  "רעננה",
  "הרצליה",
  "רמת השרון",
  "כוכב יאיר–צור יגאל",
];

const areasForAcCampaigns = [
  "בת ים",
  "חולון",
  "ראשון לציון",
  "נס ציונה",
  "רחובות",
  "באר יעקב",
  "מודיעין-מכבים-רעות",
  "נחלים",
  "נתניה",
  "אבן יהודה",
  "קדימה-צורן",
  "תל מונד",
  "חוף השרון",
];

export const sofaServiceAreas = sharedAreas;
const coreWallAreas = [
  ...sharedAreas,
  ...areasForAcCampaigns,
  "כפר יונה",
];
export const miniCentralServiceAreas = [
  ...sharedAreas,
  ...areasForAcCampaigns,
  "גן רווה",
  "יבנה",
];

// Limit the new corridor to the approved AC and property services.
const northernAreas = ["חדרה", "פרדס חנה־כרכור", "אור עקיבא", "קיסריה", "חריש"];
export const wallMountedAcServiceAreas = [...coreWallAreas, ...northernAreas, "עמק חפר", "לב השרון"];
export const publicServiceAreas = [...new Set([...coreWallAreas, ...miniCentralServiceAreas])];

export const propertyServiceAreas = [...publicServiceAreas, ...northernAreas];

// Display order for the public service areas.
const serviceRegions = [
  {
    name: "מרכז וגוש דן",
    areas: ["תל אביב-יפו", "רמת גן", "גבעתיים", "בני ברק", "בת ים", "חולון"],
  },
  {
    name: "מזרח המרכז ובקעת אונו",
    areas: ["פתח תקווה", "ראש העין", "קריית אונו", "אור יהודה", "יהוד-מונוסון", "סביון", "מגשימים", "נחלים", "שוהם"],
  },
  {
    name: "השרון",
    areas: ["הרצליה", "רמת השרון", "הוד השרון", "רעננה", "כפר סבא", "דרום השרון", "כוכב יאיר–צור יגאל", "נתניה", "כפר יונה", "אבן יהודה", "קדימה-צורן", "תל מונד", "חוף השרון", "עמק חפר", "לב השרון"],
  },
  {
    name: "חדרה והסביבה",
    areas: northernAreas,
  },
  {
    name: "השפלה ומודיעין",
    areas: ["ראשון לציון", "נס ציונה", "רחובות", "באר יעקב", "מודיעין-מכבים-רעות", "גן רווה", "יבנה"],
  },
] as const;

export function groupServiceAreas(areas: readonly string[]) {
  const remaining = new Set(areas);
  const groups: { name: string; areas: string[] }[] = serviceRegions.flatMap(({ name, areas: regionAreas }) => {
    const matches = regionAreas.flatMap((area) => {
      const nameOnPage = area === "תל אביב-יפו" && !remaining.has(area) ? "תל אביב" : area;
      return remaining.delete(nameOnPage) ? [nameOnPage] : [];
    });
    return matches.length ? [{ name, areas: matches }] : [];
  });

  if (remaining.size) groups.push({ name: "יישובים נוספים", areas: [...remaining] });
  return groups;
}
