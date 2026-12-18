import { getGoogleReviews } from "@/cms/reviews/source";
import { GoogleReviewsCarousel } from "@/cms/reviews/GoogleReviewsCarousel";
const patterns = {
  property: /אכלוס|איכלוס|שיפוץ|שיפוצים|מקבלן|מסירת דירה|לפני כניסה|ניקיון הדירה|ניקוי הדירה/,
  ac: /מזג[ןנ]|מיזוג|מיני מרכזי/,
  sofa: /ספה|ספות|כורס[הא]|ריפוד/,
};

// Public excerpts verified via the business profile. No profile images, IDs or private CRM fields.
const highlights = [
  {
    "author": "or",
    "date": "04.12.2026",
    "excerpt": "יהב ודורי ניקו אצלנו 3 מזגנים עיליים. כל ההתנהלות מולם הייתה מאוד נעימה, השירות מעולה, עבדו מהר ויותר חשוב מזה יסודי."
  },
  {
    "author": "Boaz",
    "date": "10.12.2026",
    "excerpt": "שני חבר׳ה צעירים, דור ויהב, בצעו אצלי ניקוי מקצועי של שני מזגנים, שכלל פרוק, ניקוי , שטיפה, והרכבה."
  },
  {
    "author": "Roman",
    "date": "08.12.2026",
    "excerpt": "אחלה חבר'ה, היו זמינים מהיום למחר. תיקתקו עבודה. מחיר טוב."
  }
] as const;
const profile = "https://maps.google.com/maps?cid=11529949065907484170";

export async function ServiceProof({kind,compact=false}:{kind:keyof typeof patterns; compact?:boolean}){
  const data=await getGoogleReviews("public");
  const reviews=data?.reviews.filter(r=>patterns[kind].test(r.text)) ?? [];
  const rating=<a href={data?.googleMapsUri ?? profile} rel="noopener noreferrer" target="_blank" className="font-bold underline underline-offset-4">
    <span className="text-amber-500" aria-hidden>★ </span>{data?.rating ?? 4.9} מתוך 5 · {data?.userRatingCount ?? 108} דירוגים לעסק ב־Google Maps
    {!data && <span className="block text-xs font-normal">נכון ל־18.12.2026</span>}
  </a>;
  if (compact) return <div className="basis-full text-sm">{rating}</div>;
  if (!data || !reviews.length) {
    const ac=kind==="ac";
    return <section className="mx-auto max-w-4xl px-5 py-8" aria-label="ביקורות לקוחות ב־Google Maps" dir="rtl">
      <h2 className="text-2xl font-black">{ac?"מה לקוחות מספרים על ניקוי המזגנים":"מה לקוחות מספרים על הצוות"}</h2>
      <p className="mt-2 text-sm theme-muted">{ac?"קטעים מביקורות על ניקוי מזגנים ב־Google Maps":"ביקורת כללית על השירות של Clean Brothers ב־Google Maps"}</p>
      <div className={ac?"mt-4 grid gap-4 sm:grid-cols-2":"mt-4"}>
        {(ac?highlights.slice(0,2):highlights.slice(2)).map(item=>
          <figure key={item.date} className="rounded-2xl border theme-card p-5">
            <span aria-label="5 מתוך 5" className="text-amber-500">★★★★★</span>
            <blockquote className="my-3 text-lg leading-8">״{item.excerpt}״</blockquote>
            <figcaption className="text-sm theme-muted"><bdi>{item.author}</bdi> · {item.date} · Google Maps</figcaption>
          </figure>
        )}
      </div>
      <div className="mt-4 text-sm">{rating}</div>
    </section>;
  }
  return <GoogleReviewsCarousel source={{...data,reviews}} content={{
    eyebrow:"ביקורות מ־Google Maps", title:"מה לקוחות מספרים על "+({property:"ניקיון בתים",ac:"ניקוי מזגנים",sofa:"ניקוי ספות וריפודים"})[kind],
    description:"ביקורות שמזכירות את השירות. הדירוג הכללי מתייחס לכל שירותי העסק.",showRatingSummary:true
  }}/>;
}
