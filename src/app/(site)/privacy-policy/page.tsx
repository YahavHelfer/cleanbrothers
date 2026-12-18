import Link from "next/link";
import { businessConfig } from "@/config/business";
import { GoogleCallTrackingNumber } from "@/components/GoogleCallTrackingNumber";
import { buildMetadata } from "@/lib/seo";

const policySections = [
  {title:"סרטונים לבקשת מחיר",content:"אפשר לשלוח את השאלון גם ללא סרטון. סרטון שתצרפו יישמר באחסון פרטי המקושר לפנייה ויהיה זמין לצוות המורשה לצורך הערכת העבודה. הימנעו מצילום אנשים, מסמכים ופרטים אישיים. לבקשת מחיקה ניתן לפנות אלינו."},
  {title:"מדידת שימוש",content:"בהסכמתכם נספור צפיות, התקדמות בשאלון ולחיצות. אם מופעל Microsoft Clarity, מפות חום והקלטות שימוש יופעלו רק בהסכמה. ניתן לשנות את הבחירה בהגדרות העוגיות."},
  {
    title: "מי אנחנו",
    content:
      "CleanBrothers מספקים שירותי ניקוי ספות, מזרנים, שטיחים, ריפודים, רכבים ומזגנים בבית הלקוח.",
  },
  {
    title: "איזה מידע נאסף",
    content:
      "בעת פנייה דרך האתר, וואטסאפ או טלפון עשוי להיאסף מידע כגון שם, טלפון, עיר, סוג השירות, הודעה ותמונות שהלקוח שולח מרצונו לצורך קבלת הערכת מחיר.",
  },
  {
    title: "צ׳אט באתר",
    content:
      "בעת שימוש בצ׳אט באתר נשמרים תוכן השיחה, השירות והעמוד שממנו החלה הפנייה במערכת ניהול הפניות שלנו, לצורך טיפול בפנייה ומענה של הצוות. עוגייה תפקודית מאפשרת להמשיך את השיחה באותו דפדפן למשך עד 24 שעות. תום תוקף העוגייה אינו מוחק את תיעוד השיחה. אין צורך להסכים לעוגיות מדידה או פרסום כדי להשתמש בצ׳אט, וניתן לפנות אלינו בבקשה לעיון או למחיקת מידע באמצעות פרטי הקשר במדיניות זו.",
  },
  {
    title: "פניות דרך Instagram / Meta",
    content:
      "בעת פנייה ל-CleanBrothers דרך Instagram / Meta, אנו עשויים לקבל ולעבד מזהה חשבון או משתמש ב-Instagram, שם תצוגה או שם משתמש כאשר הם נמסרים על ידי Meta, תוכן הודעות, מידע שהמשתמש מוסר מרצונו במהלך השיחה, וכן מידע טכני או נתוני מטא הנדרשים להפעלת חיבור ההודעות, ככל שרלוונטי.",
  },
  {
    title: "למה המידע משמש",
    content:
      "המידע משמש ליצירת קשר, מתן הצעת מחיר, תיאום שירות, טיפול בפנייה ושיפור השירות וחוויית המשתמש. מידע מפניות דרך Instagram / Meta עשוי לשמש גם למענה לפניות, שירות לקוחות, ניהול לקוחות ואנשי קשר, תיעוד היסטוריית שיחות, ניהול פנימי במערכות CRM וניהול שירות, ושיפור תפעול השירות.",
  },
  {
    title: "קוקיז וכלי מדידה",
    content:
      "כלי מדידה ופרסום מנוהלים בהתאם לבחירת המשתמש ומתחילים עם הרשאות אחסון ושימוש בנתוני פרסום במצב דחוי. ניתן לאשר, לדחות או לשנות את הבחירה בכל עת דרך הקישור לניהול העדפות עוגיות בתחתית האתר. שליחת פנייה לקבלת שירות ממשיכה לפעול גם ללא הסכמה לכלי מדידה ופרסום.",
  },
  {
    title: "שמירת מידע",
    content:
      "מידע נשמר לפרק זמן סביר הדרוש לטיפול בפנייה, תיאום שירות, תיעוד פנימי ושיפור השירות.",
  },
  {
    title: "העברת מידע לצד שלישי",
    content:
      "מידע לא יועבר לצד שלישי אלא אם הדבר נדרש לצורך תפעול השירות, שמירה על זכויות, עמידה בדרישות חוק או שימוש בכלים טכנולוגיים בסיסיים להפעלת האתר. מידע רלוונטי עשוי להיות מעובד באמצעות ספקי תשתית וטכנולוגיה הנדרשים למתן השירות, לרבות Meta וספקי תשתית, אחסון ו-CRM.",
  },
  {
    title: "זכויות המשתמש",
    content:
      "ניתן לפנות אלינו כדי לבקש עיון, תיקון או מחיקה של מידע אישי המוחזק על ידי CleanBrothers, לרבות מידע מפניות דרך Instagram / Meta, באמצעות פרטי הקשר המופיעים במדיניות זו, בכפוף להוראות הדין ולצרכי תפעול סבירים.",
  },
];

export const metadata = buildMetadata({
  title: "מדיניות פרטיות וקוקיז | CleanBrothers",
  description:
    "מדיניות פרטיות וקוקיז בסיסית של CleanBrothers: איזה מידע נאסף, למה הוא משמש ואיך ניתן ליצור קשר.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  const emailHref = `mailto:${businessConfig.email}`;
  const phoneHref = `tel:${businessConfig.phoneDisplay}`;

  return (
    <section className="section-block theme-section-clean">
      <div className="section-container">
        <article className="mx-auto max-w-4xl rounded-[1.5rem] border theme-card p-5 sm:rounded-[2rem] sm:p-10">
          <p className="text-sm font-black text-turquoise-dark">
            פרטיות וקוקיז
          </p>
          <h1 className="mt-2 text-3xl font-black leading-tight text-[var(--foreground)] sm:text-5xl">
            מדיניות פרטיות ושימוש בקוקיז
          </h1>
          <p className="mt-4 text-base leading-8 theme-muted">
            מסמך זה נועד לספק מידע כללי ושקוף על אופן השימוש במידע באתר
            CleanBrothers. הוא אינו מהווה ייעוץ משפטי ואינו מצהיר על עמידה מלאה
            בכל דרישה רגולטורית.
          </p>

          <div className="mt-6 rounded-2xl border border-turquoise/20 bg-turquoise/8 p-4">
            <h2 className="text-xl font-black">פרטי קשר</h2>
            <div className="mt-3 grid gap-2 text-sm font-bold theme-muted">
              <Link href={phoneHref} className="hover:text-turquoise-dark">
                <GoogleCallTrackingNumber />
              </Link>
              <Link href={emailHref} className="hover:text-turquoise-dark">
                {businessConfig.email}
              </Link>
            </div>
          </div>

          <div className="mt-7 grid gap-4">
            {policySections.map((section) => (
              <section
                key={section.title}
                className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface-soft)] p-4"
              >
                <h2 className="text-xl font-black text-[var(--foreground)]">
                  {section.title}
                </h2>
                <p className="mt-2 text-base leading-8 theme-muted">
                  {section.content}
                </p>
              </section>
            ))}
          </div>

          <p className="mt-7 text-sm font-bold theme-muted">
            תאריך עדכון אחרון: 27 באוקטובר 2026
          </p>
        </article>
      </div>
    </section>
  );
}
