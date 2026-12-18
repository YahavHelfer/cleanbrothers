import { getGoogleReviews } from "@/cms/reviews/source";
import { GoogleReviewsCarousel } from "@/cms/reviews/GoogleReviewsCarousel";
const patterns = {
  property: /אכלוס|איכלוס|שיפוץ|שיפוצים|מקבלן|מסירת דירה|לפני כניסה|ניקיון הדירה|ניקוי הדירה/,
  ac: /מזג[ןנ]|מיזוג|מיני מרכזי/,
  sofa: /ספה|ספות|כורס[הא]|ריפוד/,
};
export async function ServiceProof({kind,compact=false}:{kind:keyof typeof patterns; compact?:boolean}){
  const data=await getGoogleReviews("public");
  if (!data) return compact || kind!=="property"?<div className={compact?"basis-full text-sm":"my-5 text-center"}><a className="underline" href="https://www.google.com/maps/search/?api=1&query=Clean%20Brothers&query_place_id=ChIJM6V_e13OrmgRCjbDT5abAqA" target="_blank" rel="noopener noreferrer">ביקורות ב־Google Maps</a></div>:null;
  const reviews=data.reviews.filter(r=>patterns[kind].test(r.text));
  if(compact || !reviews.length) {
    if(!compact && kind==="property") return null;
    return <div className={compact?"basis-full text-sm":"my-6 text-center"}>
      <a href={data.googleMapsUri} rel="noopener noreferrer" target="_blank" className="font-bold underline underline-offset-4">
        <span className="text-amber-500" aria-hidden>★ </span>{data.rating} מתוך 5 · {data.userRatingCount} דירוגים לעסק ב־Google Maps
      </a>
    </div>;
  }
  return <GoogleReviewsCarousel source={{...data,reviews}} content={{
    eyebrow:"ביקורות מ־Google Maps", title:"מה לקוחות מספרים על "+({property:"ניקיון בתים",ac:"ניקוי מזגנים",sofa:"ניקוי ספות וריפודים"})[kind],
    description:"ביקורות שמזכירות את השירות. הדירוג הכללי מתייחס לכל שירותי העסק.",showRatingSummary:true
  }}/>;
}
