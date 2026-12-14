import Link from "next/link";
import { notFound } from "next/navigation";
import { reading, services } from "@/content/local-services";
import { Crumbs } from "@/components/LocalServicePage";
import { linkStyle } from "@/components/LocalServiceLinks";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata } from "@/lib/seo";
import { businessEntityId } from "@/lib/structured-data";
import { businessConfig } from "@/config/business";
import { isSiteReview } from "@/lib/site-review";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { getWhatsAppMessage } from "@/lib/whatsapp-messages";

export const dynamicParams=false;
type Props={params:Promise<{topic:string}>};
export function generateStaticParams(){return reading.map(p=>({topic:p.slug}))}
async function get({params}:Props){ const {topic}=await params;return reading.find(p=>p.slug===topic)??notFound() }
export async function generateMetadata(props:Props){
 const p=await get(props);
 return {...buildMetadata({title:p.title+" | Clean Brothers",description:p.intro,path:p.path}),keywords:null,
 ...(isSiteReview()?{robots:{index:false,follow:false}}:{})}
}
export default async function Article(props:Props){
 const p=await get(props), s=services[p.topic];
 const related={property:["/after-renovation-cleaning-checklist","רשימת הכנה לסיום השיפוץ"],sofa:["/sofa-cleaning-at-home","הכנה וייבוש של ספה"],mini:["/ac-mini-central-and-ducts","הבדלים בין מערכות מיזוג"]}[p.topic];
 return <article className="mx-auto max-w-3xl px-5 py-10">
  <JsonLd id="guide-article" data={{"@context":"https://schema.org","@type":"Article",headline:p.title,description:p.intro,mainEntityOfPage:businessConfig.siteUrl+p.path,author:{"@id":businessEntityId},publisher:{"@id":businessEntityId},inLanguage:"he-IL"}}/>
  <Crumbs parent="/guides" label="מדריכים" path={p.path} name={p.title}/>
  <h1 className="text-3xl font-black leading-tight sm:text-5xl">{p.title}</h1>
  <p className="my-4 text-sm theme-muted">מאת צוות Clean Brothers · 14.12.2026</p>
  <p className="text-xl leading-9">{p.intro}</p>
  {p.sections.map(({heading,body})=><section key={heading} className="mt-8"><h2 className="text-2xl font-black">{heading}</h2><p className="mt-3 text-lg leading-8">{body}</p></section>)}
  <nav aria-label="תיאום ומחירים" className="theme-card mt-8 grid justify-items-start gap-4 rounded-3xl border p-6">
    <Link className={linkStyle} href={"/"+s.path}>{s.name}</Link>
    <Link className={linkStyle} href={p.topic==="property"?"/after-renovation-cleaning#property-pricing":p.topic==="mini"?"/air-conditioner-cleaning#ac-pricing":"/sofa-cleaning-price"}>{p.topic==="property"?"מחשבון ניקיון אחרי שיפוץ":p.topic==="mini"?"מחירון ניקוי מזגנים עיליים":"מדריך מחירי ספות"}</Link>
    <Link className={linkStyle} href={related[0]}>{related[1]}</Link>
    <a className="btn-whatsapp" href={buildDirectWhatsAppLink(getWhatsAppMessage(s.path))} data-whatsapp-service={s.path} data-whatsapp-location="quote">התייעצות בוואטסאפ</a>
    <a className={linkStyle} href={"tel:"+businessConfig.phoneDisplay}>שיחה עם הצוות</a>
  </nav>
 </article>
}
