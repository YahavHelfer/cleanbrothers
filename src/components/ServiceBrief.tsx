import { HeroPhoto, LeadHero } from "./LeadHero";
import {mattressPrices} from "@/content/upholstery-prices";
import {isWhatsAppService} from "@/lib/whatsapp-messages";

type Guide={
 image:string; caption:string; note:string; benefits:[string,string,string];
 items:[string,string,string]; question:string; section?:[string,string];
};
export const guideFor:Partial<Record<string,Guide>>={
 "/mattress-cleaning":{image:"mattress",caption:"ניקוי מזרנים בבית",note:"בחרו גודל וצדדים לחישוב המחיר",benefits:["שאיבת אבק","טיפול בכתמים","התאמה לבד"],question:"",items:["","",""],section:["#mattress-quote","למחיר לפי גודל המזרן"]},
 "/armchair-chair-cleaning":{image:"chair",caption:"לכיסאות אוכל, כורסאות וכיסאות משרדיים",note:"להצעת מחיר, שלחו תמונה וציינו כמה פריטים יש לנקות.",benefits:["מושבים","משענות","התאמה לבד"],
 question:"מה תרצו שננקה?",items:["צלמו כיסא או כורסה בשלמותם.","ציינו כמה פריטים יש מכל סוג.","הוסיפו צילום של כתם או אזור שדורש תשומת לב."]},
 "/delicate-upholstery-cleaning":{image:"delicate",caption:"בדיקת התאמה באזור נסתר",note:"שלחו תמונה של הריפוד ושל תווית הטיפול כדי שנוכל להעריך מחיר.",benefits:["בדיקת הבד","בחירת חומר","בקרת לחות"],
 question:"איך נבדוק אם הניקוי מתאים?",items:["צלמו את הפריט כולו באור יום.","צרפו תקריב של הבד ושל הוראות היצרן, אם יש.","ספרו מה גרם לכתם ובאילו חומרים השתמשתם עד עכשיו."]},
 "/car-upholstery-cleaning":{image:"car",caption:"ניקוי מושבי בד אצלכם בחניה",note:"להצעת מחיר, שלחו תמונה של המושבים וציינו את דגם הרכב.",benefits:["שאיבת מושבים","טיפול בכתמים","ניקוי במקום"],
 question:"מה נדרש לניקוי אצלכם בחניה?",items:["ציינו אילו מושבים ודיפונים תרצו לנקות.","צרפו צילום כללי ותקריב של הכתמים.","ודאו שיש מקום עבודה ליד הרכב וגישה למים ולחשמל."]},
 "/carpet-cleaning":{image:"carpet",caption:"התאמת הניקוי לסוג הסיבים",note:"שלחו תמונה ומידות משוערות של השטיח לקבלת הצעת מחיר.",benefits:["בדיקת הסיבים","שאיבה","טיפול בכתמים"],
 question:"מה יעזור לנו להעריך את המחיר?",items:["צלמו את השטיח כולו, כולל הקצוות.","ציינו אורך ורוחב משוערים.","הוסיפו תקריב של הכתם ושל תווית היצרן, אם יש."]},
 "/window-cleaning":{image:"window",caption:"זכוכית, מסגרות ומסילות",note:"הצעה לפי תמונה וגישה בטוחה לחלונות. ללא עבודות בגובה או סנפלינג.",benefits:["זכוכית","מסגרות","מסילות"],
 question:"אילו חלונות תרצו לנקות?",items:["צלמו מבפנים את החלונות ואת הגישה אליהם.","ציינו כמה חלונות יש ובאילו חדרים.","אם תרצו גם ניקוי תריסים ורשתות, צרפו תמונה שלהם."]},
 "/post-renovation-cleaning":{image:"renovation",caption:"ניקיון לדירה ריקה לפי מצב הנכס",note:"בחרו את סוג הניקיון כדי לראות מחיר פתיחה ולחשב אומדן לדירה.",benefits:["הערכת שטח","התאמה לריצוף","תיאום מראש"],
 question:"",items:["","",""],section:["#property-scope-title","להשוואת שירותים ומחירים"]},
};
export function ServiceCover({path,title,wa,phone}:{path:string; title:string;wa?:string;phone?:string}){
 const x=guideFor[path];
 if(!x)return null;
 const key=path.slice(1);
 const mattress=key==="mattress-cleaning";
 return <LeadHero kind="service" title={title} phone={phone} wa={wa} caption={x.caption}
   artwork={x.image === "carpet" ? <HeroPhoto name="carpet"/> : <img src={"/motion/"+x.image+".webp"} alt="" fetchPriority="high"/>}
   service={isWhatsAppService(key)?key:undefined} note={x.note} benefits={x.benefits}
   price={mattress?mattressPrices.single.one:undefined} rateUnit="למזרן יחיד" rateDetail="צד אחד · כולל מע״מ"
   jump={x.section?.[0]??"#contact-form"} label={x.section?.[1]??"להשארת פרטים בטופס"}/>;
}
const sofaPhotoGuide: Pick<Guide, "question" | "items"> = {
 question: "מה לשלוח בוואטסאפ להצעת מחיר?",
 items: [
   "צלמו את הספה מרחוק כך שיראו את כולה.",
   "אפשר גם לצרף תקריב של הבד כדי שנראה את המרקם.",
   "ציינו אם יש כתמים או ריחות חריגים ובאיזה אזור בספה.",
 ],
};

export function QuoteBrief({path,whatsappHref}:{path:string;whatsappHref?:string}){
 const sofa = path === "/sofa-cleaning";
 const guide = sofa ? sofaPhotoGuide : guideFor[path];
 if(!guide?.question)return null;
 return <section className="cb-quote-card" id={sofa ? "sofa-photo-guide" : "photo-guide"}>
   <h2>{guide.question}</h2>
   <ol>{guide.items.map(item=><li key={item}>{item}</li>)}</ol>
   {whatsappHref ? (
     <a href={whatsappHref} className="cb-request" data-whatsapp-location="quote"
        data-whatsapp-service={isWhatsAppService(path.slice(1)) ? path.slice(1) : undefined}
        target="_blank" rel="noreferrer">{sofa ? "שלחו תמונה בוואטסאפ" : "לשליחת התמונות בוואטסאפ"}</a>
   ) : <a href="#contact-form" className="cb-request">לבקשת הצעת מחיר</a>}
 </section>;
}
