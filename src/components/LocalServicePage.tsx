import { LeadHero } from "./LeadHero";
import { PropertyCleaningPricing } from "./PropertyCleaningPricing";
import { getPropertyCleaningService } from "@/content/property-cleaning-services";
import "./city-lead.css";
import { CleaningFilm } from "@/components/CleaningFilm";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { localPages, services, type Topic } from "@/content/local-services";
import { buildMetadata } from "@/lib/seo";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { businessConfig } from "@/config/business";
import { JsonLd } from "./JsonLd";
import { ContactForm } from "./ContactForm";
import { GoogleCallTrackingNumber } from "./GoogleCallTrackingNumber";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { getWhatsAppMessage } from "@/lib/whatsapp-messages";
import { sofaStartingPrice } from "@/content/upholstery-prices";
import { miniCentralStartingPrice } from "@/content/local-ac-prices";
import { getPropertyPriceBand, propertyCleaningPrices } from "@/content/property-cleaning-pricing";
import { propertyCleaningLandings } from "@/data/propertyCleaningCopy";
import { getPublicService } from "@/cms/content/public-source";
import { getPrimaryServiceImage } from "@/lib/service-images";
import { BeforeAfterCard } from "./BeforeAfterCard";
import { isSiteReview } from "@/lib/site-review";
import { NearbyServices, PropertyOptions, MoreReading, linkStyle } from "./LocalServiceLinks";

export function lookup(topic:Topic,slug:string){
 return localPages.find(p=>p.slug===slug && p.topic===topic)??notFound();
}
type Entry=ReturnType<typeof lookup>;
export function localMetadata(p:Entry){
 const tail={sofa:"מחיר ותיאום בבית",mini:"מחיר ובדיקת גישה",property:"מחירון לדירות"};
 const focus = /[?.!]$/u.test(p.focus) ? p.focus : p.focus + ".";
 return {...buildMetadata({title:p.title+" | "+tail[p.topic]+" | Clean Brothers",
  description:p.title+". "+focus+" "+({sofa:"בדקו מחיר פתיחה ושלחו תמונות של הספה והכתמים להצעה לפי גודל וסוג הבד.",mini:"ראו מה כולל הניקוי ואילו תמונות לשלוח לבדיקת התאמה והצעת מחיר.",property:"בדקו מחיר לפי חדרים ושטח ושלחו תמונות של שאריות השיפוץ להצעה מותאמת."})[p.topic],path:p.path}),
  keywords:null,...(isSiteReview()?{robots:{index:false,follow:false}}:{})};
}
export function Crumbs({name,path,parent,label}:{name:string;path:string;parent:string;label:string}) {
 const items=[["בית","/"],[label,parent],[name,path]];
 return <>
  <JsonLd id="page-trail" data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:items.map(([title,url],i)=>({"@type":"ListItem",position:i+1,name:title,item:businessConfig.siteUrl+url}))}}/>
  <nav aria-label="פירורי לחם" className="mb-6 text-sm leading-6"><Link href="/">בית</Link> / <Link href={parent}>{label}</Link> / <span aria-current="page">{name}</span></nav>
 </>
}
async function ServicePhoto({topic}:{topic:Topic}){
 if(topic==="property"){
   const cfg=propertyCleaningLandings["after-renovation-cleaning"];
   const photo=getPrimaryServiceImage(cfg);
   return photo?<Image src={photo} width={720} height={480} sizes="(max-width: 720px) 95vw, 720px" loading="lazy" className="mx-auto mt-6 h-auto max-h-96 rounded-3xl object-contain" alt={cfg.imageAlt}/>:null;
 }
 const {page}=await getPublicService(topic==="sofa"?"sofa-cleaning":"mini-central-air-conditioner-cleaning");
 const config=page.content;
 if(config.resultsHidden)return null;
 if(topic==="sofa" && config.beforeAfter)return <section className="mx-auto mt-8 max-w-xl"><h2 className="mb-3 text-xl font-black">דוגמה לניקוי ספה לפני ואחרי</h2><BeforeAfterCard {...config.beforeAfter} variant="gallery"/></section>;
 const src=getPrimaryServiceImage(config);
 return src?<Image src={src} width={720} height={480} sizes="(max-width: 720px) 95vw, 720px" loading="lazy" className="mx-auto mt-6 h-auto max-h-96 rounded-3xl object-contain" alt={config.imageAlt||services[topic].name} />:null;
}
const advice={
 sofa:["איך מתאימים את הניקוי לריפוד?","בספת בד ישרה, פינתית או נפתחת בודקים את סוג האריג, התפרים ומצב הכתם. מתאימים את שיטת הניקוי, מבצעים ניקוי ושאיבה ומסבירים איך לאוורר את הספה. כתמים ישנים וריחות שחדרו למילוי לא תמיד נעלמים לחלוטין.","מה משפיע על המחיר?","מספר המושבים, הכריות הנפרדות, סוג הבד ומצב הריפוד. שלחו צילום של הספה בשלמותה לפני קביעת הביקור."],
 mini:["איך מתבצע ניקוי מיני מרכזי?","ריח בהפעלה או אבק סביב הפתחים הם סיבה לבדוק את המערכת. נבדוק את פתח הגישה ואת מבנה היחידה ונסכם אילו חלקים ניתן לנקות, לרבות פילטרים, מאייד, מנוע ופתחים נגישים. ניקוי תעלות אינו כלול במחיר הבסיסי.","מה צריך לדעת על הדגם?","צרפו את שם היצרן ומספר הדגם אם הם זמינים, ללא פירוק. ההתאמה נקבעת לפי הגישה בפועל. בעיית קירור או תקלה מכנית מחייבת בירור עם טכנאי."],
 property:["איזה מחירון מתאים לדירה שלכם?","בחרו לפי מצב הנכס. הקישור מוביל למחשבון לפי חדרים, שטח ורמת לכלוך. בבתים פרטיים ובפנטהאוזים ההצעה אישית.","מה נכלל בהצעה הכתובה?","סכמו את רשימת החדרים והמשטחים הנגישים. ציינו אם נדרש ניקוי פנים ארונות, חלונות ומסילות או בדיקה של שאריות בנייה. אין להניח שפוליש או הסרת כל כתם כלולים במחיר."]
};
export function LocalServicePage({entry:p}:{entry:Entry}){
 const s=services[p.topic], [title,body,q,a]=advice[p.topic];
 // Keep city URLs stable while matching the parent of newer renovation pages.
 const parent=p.topic==="property"?"/after-renovation-cleaning":"/"+s.path;
 const parentLabel=p.topic==="property"?"ניקיון אחרי שיפוץ":s.name;
 const renovation=p.topic==="property"?(getPropertyCleaningService(parent)??notFound()):undefined;
 const message=p.topic==="property"?"היי, אשמח להצעת מחיר לניקיון אחרי שיפוץ ב"+p.city+".":getWhatsAppMessage(s.path);
 return <article>
  <JsonLd id="local-service" data={{...buildPageServiceJsonLd({serviceName:p.title,intro:p.intro,path:p.path}),areaServed:{"@type":"City",name:p.city}}}/>
  {p.topic!=="mini"&&<div className="cb-city-lead scroll-mt-20" id="local-service-contact">
   <LeadHero kind={renovation?"property":"sofa"} title={p.title} city={p.city}
     caption={renovation?"טיפול באבק בנייה ושאריות שיפוץ":"התאמת הניקוי לסוג הריפוד"}
     artwork={renovation ? <img src="/motion/renovation.webp" alt="" fetchPriority="high"/> : p.topic==="sofa" ? (
       <picture>
         <source media="(min-width: 1000px)" srcSet="/motion/sofa-extraction-wide.webp" />
         <img className="cb-sofa-photo" src="/motion/sofa-extraction.webp" width={760} height={570} alt="" fetchPriority="high" />
       </picture>
     ) : undefined}
     price={renovation?getPropertyPriceBand(propertyCleaningPrices[0],renovation.id)[0]:sofaStartingPrice}
     note={renovation?"הצעה סופית לאחר בדיקת פרטי הדירה.":"שלחו תמונה של הספה לקבלת הצעה"}
     wa={buildDirectWhatsAppLink(message)} service={renovation?.key??s.path} phone={"tel:"+businessConfig.phoneDisplay}
     jump={renovation?"#property-pricing":"#contact-form"} label={renovation?"לחישוב מחיר לפי הדירה":"לבקשת הצעת מחיר"}/>
  </div>}
  {renovation&&<PropertyCleaningPricing pageService={renovation} review={isSiteReview()}/>}
  <div className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
  <Crumbs name={p.city} path={p.path} parent={parent} label={parentLabel}/>
  {p.topic==="mini"?<header className="rounded-3xl border bg-sky-950 p-6 text-white sm:p-10">
   <p className="text-sm font-bold text-teal-200">Clean Brothers · עסק בבעלות מילואימניקים</p>
   <h1 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">{p.title}</h1>
   <p className="my-4 text-xl font-bold">{miniCentralStartingPrice} כולל מע״מ</p>
   <p className="max-w-2xl leading-7">{p.intro}</p>
   <div id="local-service-contact" className="mt-5 flex scroll-mt-24 flex-wrap gap-3">
    <a data-whatsapp-location="hero" data-whatsapp-service={s.path} className="btn-whatsapp" href={buildDirectWhatsAppLink(message)}>הצעת מחיר בוואטסאפ</a>
    <a className="rounded-full bg-white px-5 py-3 font-bold text-sky-950" href={"tel:"+businessConfig.phoneDisplay}><GoogleCallTrackingNumber/></a>
   </div>
  </header>:<div className="theme-card rounded-3xl border p-5 sm:p-8">
   <p className="text-sm font-bold theme-muted">Clean Brothers · עסק בבעלות מילואימניקים</p>
   <p className="my-3 max-w-2xl leading-7">{p.intro}</p>
   <div className="flex flex-wrap gap-5">
    <a className={linkStyle} href="#contact-form">בקשת הצעת מחיר</a>
    <a href={"tel:"+businessConfig.phoneDisplay} className={linkStyle}><GoogleCallTrackingNumber/></a>
   </div>
  </div>}
  {p.topic === "sofa" && <CleaningFilm service="sofa" contactHref="#local-service-contact" />}
  <section className="my-8"><h2 className="text-2xl font-black">{p.focus}</h2>
   <h3 className="mt-4 text-lg font-bold">{p.detail}</h3><p className="mt-2 max-w-3xl leading-8">{p.body}</p></section>
  <section className="theme-card rounded-3xl border p-5 sm:p-8"><h2 className="text-2xl font-black">{title}</h2><p className="mt-2 leading-8">{body}</p>
  {p.topic==="property"?<PropertyOptions/>:<Link href={p.topic==="sofa"?"/sofa-cleaning-price":"/ac-mini-central-and-ducts"} className={linkStyle}>{p.topic==="sofa"?"מדריך מחיר לניקוי ספה":"מה ההבדל בין ניקוי המערכת לניקוי תעלות?"}</Link>}</section>
  <section className="my-8"><h2 className="text-2xl font-black">שאלות לקראת הביקור ב{p.city}</h2>
  {[[p.question,p.answer],[q,a]].map(([question,answer])=><div className="mt-4" key={question}><h3 className="font-black">{question}</h3><p className="max-w-3xl leading-8">{answer}</p></div>)}</section>
  {p.topic==="property"&&(
   <section id="contact-form" className="my-8 scroll-mt-24 rounded-3xl border p-5 md:p-9" aria-labelledby="renovation-quote-title">
    <h2 id="renovation-quote-title" className="mb-2 text-2xl font-black">הצעה לניקיון אחרי שיפוץ ב{p.city}</h2>
    <p className="mb-5 leading-7">ציינו מה שופץ, מה שטח הדירה ומתי תרצו שנגיע. אם נשארו כתמי צבע או אבק בנייה בחלונות ובמסילות, ציינו זאת כדי שנוכל להעריך את היקף הניקיון.</p>
    <ContactForm initialCity={p.city} initialService="after_renovation" propertyEstimateEnabled review={isSiteReview()}/>
   </section>
  )}
  <ServicePhoto topic={p.topic}/>
  {p.topic==="sofa"&&<section id="contact-form" className="my-8 scroll-mt-24 rounded-3xl border p-5 md:p-9">
    <h2 className="mb-2 text-2xl font-black">הצעת מחיר עבור {p.title}</h2>
    <p className="mb-5 leading-7">ציינו את מספר המושבים, סוג הבד והכתמים שחשוב לכם לנקות.</p>
    <ContactForm initialCity={p.city} initialService={s.name} review={isSiteReview()}/>
  </section>}
  <NearbyServices slug={p.slug} current={p.path}/>
  <div className="mt-6"><MoreReading topic={p.topic}/><Link href={parent} className={linkStyle}>לכל הפרטים על {parentLabel}</Link></div>
  </div>
 </article>
}
