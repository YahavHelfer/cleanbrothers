import Link from "next/link";
import { CommercialAcIllustration } from "./CommercialAcIllustration";
import { ContactForm } from "./ContactForm";
import { JsonLd } from "./JsonLd";
import { ServiceAreas, serviceAreasContent } from "@/sections/ServiceAreas";
import { businessConfig } from "@/config/business";
import { wallMountedAcServiceAreas } from "@/config/service-areas";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { getWhatsAppMessage } from "@/lib/whatsapp-messages";
import { isSiteReview } from "@/lib/site-review";

const pages = {
  office: {
    slug: "business-ac-cleaning", anchor: "business-contact", name: "ניקוי מזגנים למשרדים ולעסקים",
    intro: "ממשרד קטן ועד קומה שלמה, מתאמים את הניקוי לפי חדרים ושעות הפעילות. אפשר להתחיל בחדר הישיבות, להמשיך בעמדות הפנויות ולתכנן ביקור חוזר לפי הצורך.",
    prompt: "להצעת מחיר למשרד", title: "איך מתכננים ניקוי בלי לפנות את כל המשרד?",
    steps: [
      ["ממפים את היחידות", "רשמו כמה מזגנים יש בכל חדר. הפרידו בין עיליים, קסטות ומיני מרכזי. אם הסוג לא ברור, שלחו תמונה של כל סוג מזגן."],
      ["קובעים סדר עבודה", "ציינו חדרים שצריך להשאיר פעילים, מגבלות כניסה ושעות פנויות. נתאם את פינוי העמדות ליד כל יחידה ואת הגישה לציוד."],
      ["מסכמים מה כלול", "נפרט אילו מסננים, פתחים וחלקים פנימיים נגישים אפשר לנקות, מה דורש בדיקה נוספת ומה המחיר הכולל מע״מ לפני שמתחילים."],
    ],
    questions: [
      ["צריך לסגור את המשרד בזמן הניקוי?", "את האזור שמתחת ליחידה צריך לפנות. במשרד עם כמה חדרים ניתן לתאם מעבר בין אזורים. כשמערכת אחת משרתת את כל הקומה, נבדוק מראש אילו חדרים יושפעו מהפסקת המיזוג."],
      ["עדיף ניקוי חד־פעמי או תקופתי?", "אם הבעיה ממוקדת ביחידה אחת, אפשר להתחיל בביקור נקודתי. במשרד פעיל לאורך שעות רבות אפשר לבקש תוכנית תקופתית לפי עומס השימוש, מצב המזגנים והנחיות היצרן."],
      ["אפשר לקבל הצעה גם לקליניקה, חנות או מוסד?", "כן. ציינו את סוג המקום, העיר, מספר היחידות, גובה התקרה ומגבלות הגישה. אם נדרש אישור של חברת הניהול, כדאי לתאם אותו מראש."],
    ],
    note: "לדוגמה, למשרד עם ארבעה מזגנים עיליים ושתי קסטות שלחו תמונה של כל סוג יחידה ואת שעות הפניות של חדר הישיבות. נפרט את ההצעה לפי סוגי המזגנים.",
  },
  cassette: {
    slug: "cassette-air-conditioner-cleaning", anchor: "cassette-contact", name: "ניקוי מזגן קסטה בתקרה",
    intro: "רואים בתקרה יחידה מרובעת עם סבכה במרכז ופתחים בצדדים? ייתכן שזה מזגן קסטה. שלחו תמונה מהחדר ונבדוק איזו גישה נדרשת ומה ניתן לנקות בדגם שלכם.",
    prompt: "להצעת מחיר לקסטה", title: "מה כולל ניקוי מזגן קסטה?",
    steps: [
      ["זיהוי הדגם ובדיקת הגישה", "בודקים את מבנה הפאנל, גובה התקרה והמקום הפנוי מתחת ליחידה. נסכם מראש אם נדרש ציוד גישה מיוחד."],
      ["הכנת האזור וניקוי", "מתאמים פינוי או כיסוי של עמדות וציוד רגיש. מנקים את המסננים, הסבכה ופתחי האוויר, ובודקים אילו חלקים פנימיים נגישים בהתאם לדגם ולהיקף שסוכם."],
      ["סיום ובדיקת הפעלה", "לאחר החזרת החלקים שנפתחו בודקים את פעולת היחידה. אם נדרש תיקון או שפירוק נוסף אינו אפשרי בביקור, נסביר מה נשאר לבדוק."],
    ],
    questions: [
      ["איך מבדילים בין קסטה למיני מרכזי?", "בקסטה לרוב רואים פאנל של יחידה שלמה בתקרה. במיני מרכזי אפשר לראות כמה פתחי אוויר נפרדים ופתח שירות. תמונה רחבה של התקרה עוזרת לזיהוי."],
      ["כמה עולה לנקות קסטה?", "ההצעה נקבעת לפי הדגם, הכמות, גובה התקרה, הגישה ומצב הלכלוך. חבילות המזגנים העיליים מיועדות ליחידות קיר בלבד. תקבלו מחיר כולל מע״מ לפני אישור העבודה."],
      ["יש טפטוף או רעש חריג. להזמין ניקוי?", "ציינו מתי הבעיה מופיעה. ייתכן שנדרשת בדיקת טכנאי למערכת הניקוז או לרכיבים אחרים. תיקון תקלות אינו כלול בהצעת הניקוי."],
    ],
    note: "צרפו צילום של כל הפאנל ותמונה רחבה של הרצפה והציוד מתחתיו. אפשר לצלם מהקרקע, בלי לעלות על סולם או לפתוח את היחידה.",
  },
} as const;

export function CommercialAcPage({ kind }: { kind: keyof typeof pages }) {
  const page = pages[kind];
  const cassette = kind === "cassette";
  const path = "/" + page.slug;
  const review = isSiteReview();
  const whatsapp = buildDirectWhatsAppLink(getWhatsAppMessage(page.slug));
  const crumbs = [["בית", "/"], ["ניקוי מזגנים", "/air-conditioner-cleaning"], [page.name, path]];
  return <article dir="rtl" className="section-container py-7 sm:py-12">
    <JsonLd id={cassette ? "cassette-ac-service" : "business-ac-service"} data={{
      ...buildPageServiceJsonLd({ path, serviceName: page.name, intro: page.intro }),
      areaServed: wallMountedAcServiceAreas.map(name => ({ "@type": "Place", name })),
    }} />
    <JsonLd id="commercial-ac-breadcrumbs" data={{ "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: businessConfig.siteUrl + href })) }} />
    <nav aria-label="מיקום באתר" className="mb-5 flex flex-wrap gap-2 text-sm theme-muted">
      {crumbs.map(([name, href], i) => i === 2 ? <span key={href} aria-current="page">{name}</span> :
        <span key={href}><Link href={href} className="underline underline-offset-4">{name}</Link> /</span>)}
    </nav>
    <section className="grid items-center gap-1 overflow-hidden rounded-[2rem] bg-[#092d48] px-6 py-8 text-white sm:px-10 sm:py-12 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <p className="mb-3 font-bold text-[#71e5dd]">{cassette ? "מיזוג תקרתי" : "שירות לעסקים ולמוסדות"}</p>
        <h1 className="text-3xl font-black leading-tight text-white sm:text-5xl">{page.name}</h1>
        <p className="mt-5 max-w-xl leading-7 text-slate-100 sm:text-lg sm:leading-8">{page.intro}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href={"#" + page.anchor} className="rounded-xl bg-[#71e5dd] px-5 py-3 font-black text-[#092d48] hover:bg-white">{page.prompt}</a>
          {!review && <a data-whatsapp-service={page.slug} data-whatsapp-location="hero" href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-teal-200 px-5 py-3 font-bold text-white">שליחת תמונות בוואטסאפ</a>}
          {!review && <a className="px-1 py-3 font-bold underline underline-offset-4" href={`tel:${businessConfig.phoneDisplay.replace(/[^0-9+]/g, "")}`}>שיחה עם נציג</a>}
        </div>
      </div>
      <div className="mx-auto w-full max-w-[230px] sm:max-w-sm"><CommercialAcIllustration cassette={cassette} /></div>
    </section>
    <section className="py-10 sm:py-14">
      <h2 className="text-2xl font-black sm:text-3xl">{page.title}</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {page.steps.map(([title, copy], index) => <li key={title} className="rounded-3xl border theme-card p-6">
          <span aria-hidden="true" className="text-sm font-black text-turquoise-dark">0{index+1}</span>
          <h3 className="mt-2 text-xl font-black">{title}</h3>
          <p className="mt-3 leading-7 theme-muted">{copy}</p>
        </li>)}
      </ol>
    </section>
    <section id={page.anchor} className="grid scroll-mt-24 items-start gap-7 rounded-3xl p-4 theme-section-soft sm:p-8 lg:grid-cols-2">
      <div className="sm:p-4">
        <h2 className="text-2xl font-black sm:text-3xl">{cassette ? "שתי תמונות יעזרו לנו לתמחר" : "הצעה לפי מספר וסוג המזגנים"}</h2>
        <p className="my-4 leading-8">{page.note}</p>
        {review ? <p className="font-bold">תצוגה מקדימה בלבד. הפרטים לא יישלחו לצוות.</p> :
          <a className="btn-primary inline-flex" data-whatsapp-service={page.slug} data-whatsapp-location="contact" href={whatsapp} target="_blank" rel="noopener noreferrer">להצעת מחיר בוואטסאפ</a>}
      </div>
      <ContactForm initialService="ניקוי מזגנים" businessAc={!cassette} cassetteAc={cassette} review={review} />
    </section>
    <section className="mx-auto max-w-4xl py-10">
      <h2 className="mb-4 text-2xl font-black">שאלות נפוצות</h2>
      {page.questions.map(([q,a]) => <details key={q} className="border-b border-[var(--card-border)] py-2">
        <summary className="cursor-pointer py-3 text-lg font-bold">{q}</summary>
        <p className="pb-4 leading-8 theme-muted">{a}</p>
      </details>)}
      <nav aria-label="שירותי ניקוי מזגנים נוספים" className="mt-6 flex flex-wrap gap-5 font-bold underline underline-offset-4">
        <Link href="/air-conditioner-cleaning">ניקוי מזגן עילי</Link>
        <Link href="/mini-central-air-conditioner-cleaning">ניקוי מיני מרכזי</Link>
        {cassette ? <Link href="/business-ac-cleaning">ניקוי מזגנים במשרד</Link> : <Link href="/cassette-air-conditioner-cleaning">ניקוי מזגן קסטה</Link>}
      </nav>
    </section>
    <ServiceAreas areas={wallMountedAcServiceAreas} linkAcCities content={{ ...serviceAreasContent, title: "אזורי שירות לניקוי מזגנים", description: "מהמרכז והשרון ועד חדרה, חריש וקיסריה. הזמינות תלויה בסוג המערכת ובגישה ליחידה." }} />
  </article>;
}
