export const localAcBasePath = "/air-conditioner-cleaning";

const localAcCities = {
  "petah-tikva": {
    name: "פתח תקווה",
    description: "ניקוי מזגנים בפתח תקווה. הכינו תמונה של כל יחידה ותאמו ניקוי מרוכז לכמה חדרים בביקור אחד.",
    localTitle: "ניקוי כמה מזגנים באותה דירה",
    localCopy: "אם יש מזגנים בחדרי השינה ובסלון, שלחו מראש תמונה של כל יחידה וציינו באיזה חדר היא נמצאת. בדירות עם חניון או כניסה נפרדת לבניין, כדאי לציין מראש באיזו כניסה אפשר לפרוק את הציוד.",
    question: "מה צריך לשלוח לתמחור כמה מזגנים בביקור אחד?",
    answer: "שלחו תמונה של כל יחידה וציינו באיזה חדר היא נמצאת. סוג העבודה והגישה נבדקים לכל יחידה לפני מתן הצעה.",
  },
  "rosh-haayin": {
    name: "ראש העין",
    description: "ניקוי מזגנים בראש העין. כך תבדקו אם המזגן שהריח מגיע ממנו הוא עילי או מיני מרכזי.",
    localTitle: "יש מזגן עילי ופתחים של מיני מרכזי באותה דירה?",
    localCopy: "אם בבית בראש העין יש גם יחידה על הקיר וגם פתחי אוויר בתקרה, ציינו באיזה חדר מורגש הריח ואיזו מערכת פעלה באותו רגע. צלמו את היחידה שעל הקיר ואת פתח האוויר הרלוונטי. אם הבעיה מופיעה בכמה חדרים בזמן שהמערכת המרכזית פועלת, ציינו באילו חדרים כדי שנוכל לכוון את הבדיקה למערכת המתאימה.",
    question: "איך מתמחרים בית שיש בו עילי ומיני מרכזי?",
    answer: "ניקוי עילי מתומחר לפי מספר היחידות באותו ביקור. למיני מרכזי יש מחיר נפרד. ציינו כמה יחידות עיליות תרצו לנקות, ואם תרצו לבדוק גם את המערכת המרכזית, צרפו צילום של פתח השירות כפי שרואים אותו מהחדר.",
  },
  herzliya: {
    name: "הרצליה",
    description: "ניקוי מזגנים בהרצליה. בדקו מראש איך להכין את הגישה למזגן מעל ארון או ריהוט.",
    localTitle: "המזגן מותקן גבוה או מעל ריהוט?",
    localCopy: "לקראת ביקור בהרצליה, צלמו את המזגן מרחוק כך שיראו את הרצפה, היחידה והמרווח מתחתיה. צלמו גם מהצד אם ארון קבוע, משטח מטבח או מדרגות מגבילים את הגישה. כך אפשר לבדוק מראש אם יש מקום יציב לציוד ולכיסוי בזמן הניקוי.",
    question: "צריך להזיז ריהוט לפני הביקור?",
    answer: "אפשר לפנות פריטים קטנים שמתחת ליחידה. אם יש רהיט כבד או קבוע, השאירו אותו במקום ושלחו תמונה מראש. בזמן התיאום נוכל לומר אם צריך לפנות עוד שטח.",
  },
  "tel-aviv": {
    name: "תל אביב",
    description: "ניקוי מזגנים בתל אביב. אישור הגעה ומחיר סופי לפי הכתובת, הגישה לבניין ואפשרות לפריקת ציוד.",
    localTitle: "כך מתאמים ביקור וגישה ברחוב שלכם",
    localCopy: "שלחו רחוב ומספר בית, קומה, והאם יש מעלית. אם הכניסה נמצאת ברחוב צדדי או שפריקת ציוד אפשרית רק בשעות מסוימות, ציינו זאת בתיאום. נאשר את ההגעה ואת המחיר הסופי לפי הכתובת, תנאי הגישה וסוג העבודה.",
    question: "מה עושים אם אין חניה ליד הבניין?",
    answer: "עדכנו אם יש נקודת פריקה סמוכה, כניסה חלופית או מגבלת שעות. אם עדיין אין מקום לפריקה, ציינו זאת ונבדוק את אפשרות ההגעה לפני שנקבע מועד.",
  },
} as const;

export const localAcCityLinks = Object.entries(localAcCities).map(([slug, city]) => ({
  name: city.name,
  path: `${localAcBasePath}/${slug}`,
}));

export function getLocalAcCity(slug: string) {
  return Object.hasOwn(localAcCities, slug) ? localAcCities[slug as keyof typeof localAcCities] : undefined;
}

// This list controls public routes, internal links and sitemap inclusion together.
const publishedCitySlugs: readonly (keyof typeof localAcCities)[] = [
  "petah-tikva",
  "rosh-haayin",
  "herzliya",
  "tel-aviv",
];

export function isPublishedLocalAcCity(slug: string) {
  return publishedCitySlugs.some(city => city === slug);
}

export const publishedLocalAcLinks = localAcCityLinks.filter(
  ({ path }) => isPublishedLocalAcCity(path.slice(localAcBasePath.length + 1)),
);
