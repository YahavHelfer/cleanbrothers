export const propertyCleaningServices = [
  {
    key: "before-occupancy-cleaning",
    href: "/before-occupancy-cleaning",
    id: "before_occupancy",
    label: "ניקיון לפני אכלוס",
    description: "ניקיון של דירה יד שנייה או נכס פנוי בין דיירים, לקראת הכנסת הרהיטים והארגזים.",
    quotePrompt: "גודל הדירה, מועד המעבר והאזורים שחשוב להכין לכניסה",
    whatsapp: "היי, אשמח לקבל הצעת מחיר לניקיון לפני אכלוס.",
  },
  {
    key: "after-renovation-cleaning",
    href: "/after-renovation-cleaning",
    id: "after_renovation",
    label: "ניקיון אחרי שיפוץ",
    description: "ניקיון אבק ולכלוך שנשארו לאחר עבודת בעלי המקצוע, לפי המשטחים והאזורים שנפגעו מהשיפוץ.",
    quotePrompt: "מה שופץ, האם בעלי המקצוע סיימו ובאילו חדרים נשאר אבק או לכלוך",
    whatsapp: "היי, אשמח לקבל הצעת מחיר לניקיון אחרי שיפוץ.",
  },
  {
    key: "contractor-apartment-cleaning",
    href: "/contractor-apartment-cleaning",
    id: "contractor_apartment",
    label: "ניקיון דירות מקבלן",
    description: "ניקיון דירה חדשה לאחר מסירה. אפשר לפנות לגבי דירה אחת, מספר דירות או פרויקט.",
    quotePrompt: "מועד המסירה, מספר הדירות או החדרים והאם צפויים עוד תיקונים",
    whatsapp: "היי, אשמח לקבל הצעת מחיר לניקיון דירות מקבלן.",
  },
] as const;

export type PropertyCleaningKey = (typeof propertyCleaningServices)[number]["key"];

export function getPropertyCleaningService(path: string) {
  return propertyCleaningServices.find(service => service.href === path);
}
