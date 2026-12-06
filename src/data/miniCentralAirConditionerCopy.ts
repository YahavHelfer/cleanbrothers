import { acDuctPricingNotice, miniCentralStartingPrice } from "@/content/local-ac-prices";
import type { ServiceLandingConfig } from "@/content/service-landing";
// Import baseline. Scope evidence: special-baseline.ts (accessible parts and
// suitability by type/access), QuickPriceEstimate.tsx (mini-central inquiry).
export const miniCentralAirConditionerLanding: ServiceLandingConfig = {
  resultsHidden: true,
  path: "/mini-central-air-conditioner-cleaning",
  serviceName: "ניקוי מזגן מיני מרכזי",
  metaTitle: "ניקוי מזגן מיני מרכזי | בדיקת התאמה ותיאום | CleanBrothers",
  metaDescription: "ניקוי מזגן מיני מרכזי בבית, לפי מבנה המערכת והגישה למאייד ולפתחים. שלחו תמונה לבדיקת התאמה. את הצורך בניקוי תעלות בודקים בביקור.",
  eyebrow: "CleanBrothers • ניקוי מזגנים",
  h1: "ניקוי מזגן מיני מרכזי",
  intro: "טיפול באבק, בלכלוך ובריחות שמקורם במערכת. ניקוי מנוע, מאייד, פתחים ופילטרים בבית הלקוח, בהתאם למבנה המזגן ולגישה אליו.",
  images: ["/images/services/Air-conditioner-cleaning4.JPG"],
  imageAlt: "תיעוד ניקוי מזגן מתוך עבודות CleanBrothers — תמונת המחשה, לא מזגן מיני מרכזי",
  signsTitle: "מה בודקים לפני ניקוי מערכת מיני מרכזית?",
  signsDescription: "החלקים שניתן לנקות נקבעים לפי מבנה המערכת והגישה אליה.",
  signs: ["ניקוי מנוע", "ניקוי מאייד", "ניקוי פתחים", "ניקוי פילטרים"],
  processTitle: "שלושה צעדים לתיאום הניקוי",
  processDescription: "שולחים פרטים, מסכמים את העבודה ומתאמים ביקור בבית הלקוח.",
  process: ["שולחים תמונות של המזגן ופתח הגישה, ואת היישוב", "בודקים גישה ומאשרים יחד היקף ומחיר", "מתאמים ביקור ומנקים את המערכת"],
  benefitsDescription: `ניקוי מיני מרכזי ${miniCentralStartingPrice}, כולל מע״מ ובכפוף לבדיקת גישה.`,
  benefits: ["בדיקת התאמה לפי המערכת שלכם", "התייחסות למבנה ולנגישות", "היקף עבודה מוסכם מראש", "הערכת מחיר לפי פרטי המזגן", "פנייה נוחה בטופס או בוואטסאפ"],
  resultDescription: "צילום מתוך תיעוד המיני מרכזי הקיים ב־CleanBrothers.",
  faqs: [
  {
    "question": "האם ניקוי תעלות כלול במחיר?",
    "answer": acDuctPricingNotice
  },
  {
    "question": "כמה זמן נמשך הניקוי ומה צריך להכין?",
    "answer": "בדרך כלל כשעה וחצי עד שעתיים. תוספת תעלות ומבנה המערכת עשויים להשפיע על המשך. נדרשות נקודת מים ונקודת חשמל; חניה קרובה רצויה."
  },
  {
    "question": "האם הניקוי מסיר כל ריח או עובש?",
    "answer": "הניקוי מטפל באבק ובלכלוך ועשוי לסייע בריחות שמקורם במערכת. אין התחייבות להסרת כל ריח או עובש או לחיטוי מוחלט."
  },
  {
    "question": "האם השירות פותר נזילות ותקלות?",
    "answer": "השירות הוא ניקוי ואינו כולל תיקון נזילות או תקלות. במקרה של בעיית קירור, נזילה, רעש חריג או בעיית חשמל יש לפנות לטכנאי מזגנים."
  }
],
  relatedLinks: [],
  pageCopy: {
    "heroCta": "השאירו פרטים לתיאום",
    "whatsappCta": "שלחו תמונה בוואטסאפ לתיאום",
    "imageCaption": "תיעוד ניקוי מזגנים מהשטח — להמחשה",
    "signsEyebrow": "כלול בניקוי המערכת",
    "processEyebrow": "כך זה עובד",
    "benefitsTitle": "למה לתאם עם CleanBrothers?",
    "resultEyebrow": "תיעוד מהשטח",
    "resultTitle": "ניקוי מיני מרכזי בבית הלקוח",
    "resultHeading": "תמונות של ניקוי מזגנים",
    "resultNote": "התמונות הן מתיעוד ניקוי מזגנים קיים ואינן תיעוד של ניקוי מיני מרכזי. היקף השירות למערכת שלכם ייבדק בנפרד.",
    "galleryCta": "לגלריית העבודות",
    "faqTitle": "שאלות נפוצות על ניקוי מיני מרכזי",
    "contactEyebrow": "ניקוי מזגן מיני מרכזי",
    "contactTitle": "לתיאום ניקוי מיני מרכזי",
    "contactDescription": "השירות כבר מסומן בטופס. ציינו את היישוב ופרטים על המזגן, או שלחו תמונות בוואטסאפ לתיאום.",
    "contactWhatsappCta": "שלחו תמונה בוואטסאפ לתיאום"
}
};
