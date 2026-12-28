import { apartmentCities } from "@/content/apartment-cities";
import { isPublishedLocalAcCity } from "@/content/local-ac-pilot";
import Link from "next/link";
import { localPages, reading, services, type Topic } from "@/content/local-services";
import { propertyCleaningServices } from "@/content/property-cleaning-services";
import { formatPropertyStartingPrice } from "@/content/property-cleaning-pricing";

export const linkStyle="font-bold text-turquoise-dark underline underline-offset-4";
export function NearbyServices({slug,current}:{slug:string;current:string}) {
  const pages=localPages.filter(p=>p.slug===slug && p.path!==current);
  const wall="/air-conditioner-cleaning/"+slug;
  const extras=apartmentCities.filter(p=>p.slug===slug&&p.path!==current);
  const linkAc = current !== wall && isPublishedLocalAcCity(slug);
  if (!extras.length && !pages.length && !linkAc) return null;
  return <nav aria-label="שירותים נוספים בעיר" className="mt-8 rounded-2xl border theme-card p-5">
    <h2 className="text-xl font-black">שירותים נוספים בעיר</h2>
    <div className="mt-3 flex flex-wrap gap-5">
      {linkAc && <Link className={linkStyle} href={wall}>ניקוי מזגנים עיליים</Link>}
      {extras.map(p=><Link key={p.path} className={linkStyle} href={p.path}>{p.title}</Link>)}
      {pages.map(p=><Link className={linkStyle} key={p.path} href={p.path}>{p.title}</Link>)}
    </div>
  </nav>;
}
export function PropertyOptions(){
 return <div className="mt-4 grid gap-3 md:grid-cols-3">{propertyCleaningServices.map(s=>
  <Link key={s.id} href={s.href+"#property-pricing"} className="theme-card rounded-2xl border p-4">
   <strong className={linkStyle}>{s.label}</strong><p className="my-2 leading-7">{s.description}</p>
   <b>{formatPropertyStartingPrice(s.id)}</b>
  </Link>)}</div>
}
export function MoreReading({topic}:{topic?:Topic}){
 return <>{reading.filter(x=>!topic||x.topic===topic).map(x=>
  <Link className={linkStyle+" block py-2"} href={x.path} key={x.path}>{x.title}</Link>)}</>
}
export function ServiceResources({path}:{path:string}) {
 const property=propertyCleaningServices.find(p=>p.href===path);
 const topic=property?"property":(Object.keys(services) as Topic[]).find(t=>"/"+services[t].path===path);
 if(!topic) return null;
 const notes={
  after_renovation:["איך מתמחרים דירה עם כמה סוגי רצפה?","ציינו בנפרד היכן יש פרקט שהותקן בסוף העבודות והיכן נותרו שאריות רובה על גרניט פורצלן. שלחו תמונה רחבה ותקריב של טיפות צבע, דבק או חומרי בנייה. מסכמים מראש אילו אזורים נגישים, מה דורש בדיקה נקודתית ומה לא כלול. בבית פרטי ציינו גם מדרגות ומספר מפלסים."],
  before_occupancy:["מה כדאי לבדוק ביום עזיבת הדיירים?","פתחו את הארונות הריקים, בדקו את פנים המגירות ואת האזור שמאחורי מכשירי חשמל שכבר פונו. ציינו מה נשאר מרוהט והאם תרצו לכלול את המסילות ופנים הארונות. אם בוצעו עבודות שיוף או ריצוף, כדאי לצרף תמונות לפני בחירת מסלול הניקיון."],
  contractor_apartment:["מה להכין בין מסירת המפתח להתקנות?","עברו על רשימת התיקונים עם הקבלן. סמנו באילו חדרים צפויים קידוחים, התקנת דלתות או חיתוך משטח עבודה. צלמו את המסילות והארונות לפני הכנסת ציוד. תיאום אחרי העבודות המאובקות מצמצם את הסיכוי שתצטרכו לחזור על הניקיון."]
 } as const;
 const note=property?notes[property.id]:topic==="mini"?["האם הדגם קובע את מחיר הניקוי?","שם היצרן לבדו אינו מספיק. אם יש לכם דגם של אלקטרה, תדיראן או יצרן אחר, צרפו אותו ואת צילום פתח השירות. נבדוק התאמה לפי מבנה המערכת והגישה למאייד."] : null;
 return <section className="section-container py-8">
   {note&&<><h2 className="text-2xl font-black">{note[0]}</h2><p className="mt-2 max-w-3xl leading-8">{note[1]}</p></>}
   <h2 className="mt-5 text-xl font-black">{property?.label ?? services[topic].name} לפי עיר</h2>
   <nav aria-label="מדריכי שירות לפי עיר" className="my-3 flex flex-wrap gap-3">
     {[
       ...localPages.filter(p=>p.topic===topic && (!property || property.id==="after_renovation")),
       ...apartmentCities.filter(p=>p.service.href===path)
     ].map(p=><Link href={p.path} key={p.path} className="theme-card rounded-full border px-4 py-2 font-bold hover:underline">{property ? property.label+" ב"+p.city : p.city}</Link>)}
   </nav>
   {property && <Link className={linkStyle} href={property.id==="after_renovation"?"/after-renovation-cleaning-checklist":"/before-moving-in-cleaning"}>{property.id==="after_renovation"?"רשימת הכנה לסיום השיפוץ":"מה לבדוק בין קבלת המפתח לכניסה לדירה"}</Link>}
   <MoreReading topic={topic}/>
 </section>
}
