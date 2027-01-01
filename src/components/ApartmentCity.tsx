import { LeadHero } from "./LeadHero";
import "./city-lead.css";
import { localPages } from "@/content/local-services";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { apartmentCities } from "@/content/apartment-cities";
import { propertyCleaningLandings } from "@/data/propertyCleaningCopy";
import { buildMetadata } from "@/lib/seo";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { isSiteReview } from "@/lib/site-review";
import { getPropertyPriceBand, propertyCleaningPrices } from "@/content/property-cleaning-pricing";
import { getPrimaryServiceImage } from "@/lib/service-images";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { businessConfig } from "@/config/business";
import { JsonLd } from "./JsonLd";
import { GoogleCallTrackingNumber } from "./GoogleCallTrackingNumber";
import { Crumbs } from "./LocalServicePage";
import { MoreReading, linkStyle } from "./LocalServiceLinks";
import { PropertyCleaningPricing } from "./PropertyCleaningPricing";
import { ContactForm } from "./ContactForm";

export function apartmentEntry(path:string) {
  return apartmentCities.find(item=>item.path===path)??notFound();
}
type Entry=ReturnType<typeof apartmentEntry>;
export function apartmentMetadata(p:Entry) {
  const meta=buildMetadata({title:p.title+" | "+p.focus+" | Clean Brothers",
    description:p.title+". "+p.focus+". "+p.question+" בדקו מה נכלל, חשבו מחיר לפי חדרים ושטח וקבלו הצעה מותאמת.",path:p.path});
  return {...meta,keywords:null,...(isSiteReview()?{robots:{index:false,follow:false}}:{})};
}

export function ApartmentCity({p}:{p:Entry}) {
  const review=isSiteReview(), s=p.service, cfg=propertyCleaningLandings[s.key];
  const photo=getPrimaryServiceImage(cfg);
  const related=apartmentCities.filter(x=>x.slug===p.slug&&x.path!==p.path);
  const renovation=s.id==="after_renovation";
  return <article>
    <JsonLd id="city-service" data={{...buildPageServiceJsonLd({serviceName:p.title,intro:p.intro,path:p.path}),areaServed:{"@type":"City",name:p.city}}}/>
    <div className="cb-city-lead">
      <LeadHero kind="property" title={p.title} city={p.city}
        caption={renovation ? "טיפול באבק בנייה ושאריות שיפוץ" : s.id==="contractor_apartment" ? "הכנת דירה חדשה לאחר מסירה" : "ניקיון לפני הכנסת הרהיטים"}
        artwork={renovation ? <img src="/motion/renovation.webp" alt="" fetchPriority="high"/> : undefined}
        price={getPropertyPriceBand(propertyCleaningPrices[0],s.id)[0]}
        note={s.id==="contractor_apartment" ? "לדירה אחת. למספר דירות נתאים הצעה." : "הצעה סופית לאחר בדיקת פרטי הדירה."}
        wa={buildDirectWhatsAppLink(s.whatsapp)} service={s.key} phone={"tel:"+businessConfig.phoneDisplay}
        jump="#property-pricing" label="לחישוב מחיר לפי הדירה"/>
    </div>
    <PropertyCleaningPricing pageService={s} review={review}/>
    <div className="section-container pb-8 pt-6">
      <Crumbs name={p.city} path={p.path} parent={s.href} label={s.label}/>
      <section className="theme-card grid items-center gap-5 overflow-hidden rounded-3xl border md:grid-cols-[3fr_2fr]">
        <div className="p-5 sm:p-8">
          <h2 className="text-2xl font-black">{p.focus}</h2>
          <p className="my-4 max-w-2xl leading-8">{p.intro}</p>
          <a className={linkStyle} href="#contact-form">בקשת הצעה</a>
        </div>
        {photo&&<Image src={photo} alt={cfg.imageAlt} width={1086} height={1448}
          sizes="(max-width: 767px) 95vw, 474px" loading="lazy"
          className="max-h-80 w-full object-cover"/>}
      </section>
      <div className="my-8 grid gap-6 md:grid-cols-2">
        {[[p.scope,p.details],[p.order,p.steps]].map(([heading,body])=>
          <section className="theme-card rounded-3xl border p-6" key={heading}>
            <h2 className="mb-3 text-2xl font-black">{heading}</h2><p className="leading-8">{body}</p>
          </section>)}
      </div>
      <p className="max-w-3xl leading-8">בהצעה נסכם אילו חדרים, משטחים, חלונות ומסילות נגישים ייכללו בעבודה. ציינו מראש אם צריך לנקות פנים ארונות, תריסים או מרפסת.</p>
    </div>
    <div className="section-container py-10">
      <h2 className="mb-4 text-2xl font-black">שאלות לפני הזמנת {p.title}</h2>
      {[{question:p.question,answer:p.answer},...cfg.faqs.slice(0,2)].map(f=>
        <details className="border-b py-4" key={f.question}><summary className="cursor-pointer text-lg font-bold">{f.question}</summary><p className="mt-3 max-w-3xl leading-8">{f.answer}</p></details>)}
      <nav className="my-7 flex flex-wrap gap-5" aria-label="מידע משלים לדירה">
        <Link className={linkStyle} href={s.href}>מדריך {s.label}</Link>
        {!renovation&&localPages.some(x=>x.topic==="property"&&x.slug===p.slug)&&<Link className={linkStyle} href={"/post-renovation-cleaning/"+p.slug}>שיפצתם? ניקיון אחרי שיפוץ ב{p.city}</Link>}
        {related.map(x=><Link className={linkStyle} key={x.path} href={x.path}>{x.title}</Link>)}
        <MoreReading topic="property"/>
      </nav>
      <section id="contact-form" className="scroll-mt-24 rounded-3xl border p-5 md:p-9">
        <h2 className="text-2xl font-black">הצעת מחיר עבור {p.title}</h2>
        <p className="my-3 leading-7">כדאי לציין את {s.quotePrompt}.</p>
        <div className="mb-6 flex flex-wrap gap-4">
          <a data-whatsapp-location="city" data-whatsapp-service={s.key} href={buildDirectWhatsAppLink(s.whatsapp)} className="btn-whatsapp">הצעה בוואטסאפ</a>
          <a className="rounded-full border px-5 py-3 font-bold" href={"tel:"+businessConfig.phoneDisplay}><GoogleCallTrackingNumber/></a>
        </div>
        <ContactForm initialCity={p.city} initialService={s.id} propertyEstimateEnabled review={review}/>
      </section>
    </div>
  </article>;
}
