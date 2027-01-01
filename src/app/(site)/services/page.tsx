import { wallAcMultipleQuote } from "@/content/local-ac-prices";
import { getPublicService } from "@/cms/content/public-source";
import { PropertyCleaningLinks } from "@/components/PropertyCleaningLinks";
import { Icon } from "@/components/Icon";
import { HeroPhoto, LeadHero } from "@/components/LeadHero";
import { mattressPrices,sofaStartingPrice } from "@/content/upholstery-prices";
import { MINI } from "@/lib/mini-price";
import {wallAcOfferUnit} from "@/content/local-ac-prices";
import {propertyCleaningServices} from "@/content/property-cleaning-services";
import {getPropertyPriceBand,propertyCleaningPrices} from "@/content/property-cleaning-pricing";
import { ServiceImageCarousel } from "@/components/ServiceImageCarousel";
import { WindowCleaningVisual } from "@/components/WindowCleaningVisual";
import Link from "next/link";
import { getPublicServiceImages } from "@/cms/service-images/public-source";
import { requireServiceKey } from "@/content/service-registry";
import { services } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { getWhatsAppLink } from "@/lib/whatsapp";

export const metadata = buildMetadata({
  title: "שירותי ניקיון לבית, לעסק ולרכב | CleanBrothers",
  description:
    "ניקיון לפני אכלוס, אחרי שיפוץ ודירות מקבלן, ניקוי ספות, מזרנים, שטיחים, ריפודי רכב, מזגנים וחלונות באזור המרכז מבית CleanBrothers.",
  path: "/services",
});

export default async function ServicesPage() {
  const rows = await Promise.all(services.filter(service => service.landingPath !== "/post-renovation-cleaning").map(async service => {
    const key = requireServiceKey(service.landingPath.slice(1));
    const source = key === "mini-central-air-conditioner-cleaning" ? await getPublicService(key) : null;
    return { ...service, ...(source ? { title: source.page.displayTitle, details: source.page.content.signsDescription } : {}), key, sharedImages: await getPublicServiceImages(key) };
  }));
  return (
    <>
      <LeadHero kind="service" caption="שירותי ניקיון במרכז ובשרון"
        title="ניקוי מקצועי לבית, לעסק ולרכב" note="בחרו שירות כדי לראות מה כלול ואיך נקבע המחיר."
        wa={getWhatsAppLink()} service="general" jump="#choose-service" label="לבחירת שירות"
        artwork={<HeroPhoto name="services"/>}
        benefits={["התאמה לפריט","ציוד מקצועי","תיאום מראש"]}/>
      <section id="choose-service" className="cb-directory" aria-label="בחירת שירות">
        <h2>מה תרצו לנקות?</h2>
        {[
          {title:"ריפודים ושטיחים", items:[
            ["sofa-cleaning","ספות בד","sofa","החל מ־"+sofaStartingPrice+" ₪ לפי גודל ומצב"],
            ["mattress-cleaning","מזרנים","mattress","יחיד, צד אחד ב־"+mattressPrices.single.one+" ₪"],
            ["carpet-cleaning","שטיחים","carpet","לפי גודל וסוג הסיבים"],
            ["armchair-chair-cleaning","כורסאות וכיסאות","chair","לפי סוג וכמות"],
            ["car-upholstery-cleaning","ריפודי רכב","car","לפי תמונת המושבים"],
            ["delicate-upholstery-cleaning","ריפודים עדינים","delicate","בדיקת התאמה לבד"]
          ]},
          {title:"דירות וחלונות",items:[
            ...propertyCleaningServices.map(x=>[x.key,x.label,x.id==="after_renovation"?"renovation":"property","החל מ־"+getPropertyPriceBand(propertyCleaningPrices[0],x.id)[0].toLocaleString("he-IL")+" ₪ · 2 חדרים עד 46 מ״ר, לכלוך קל"]),
            ["window-cleaning","חלונות","window","לפי כמות וגישה בטוחה"]
          ]},
          {title:"מיזוג אוויר",items:[
            ["air-conditioner-cleaning","מזגנים עיליים","wall-still",wallAcOfferUnit+" ₪ ליחידה בהזמנת 2 ומעלה באותו ביקור"],
            ["mini-central-air-conditioner-cleaning","מיני מרכזי","mini-still",MINI.unit+" ₪ למערכת"],
            ["cassette-air-conditioner-cleaning","מזגן קסטה","","לפי תמונה וגישה לתקרה"],
            ["business-ac-cleaning","מזגנים לעסקים","","לפי סוג ומספר היחידות"]
          ]}
        ].map(({title,items})=><section key={title}>
          <h3>{title}</h3>
          <div>{items.map(([key,name,img,note])=>
           <Link key={key} href={"/"+key} prefetch={false}>
             {img?<div>{img==="mini-still"&&<small>המחשת AI</small>}<img src={"/motion/thumb/"+img+".webp"} alt="" width="96" height="84" loading="lazy"/></div>:<div><Icon name="sparkles" className="h-8 w-8"/></div>}
             <span><b>{name}</b><span>{note}{note.includes("₪")?" · כולל מע״מ":""}</span></span>
           </Link>)}</div>
        </section>)}
      </section>
      <section className="section-block reveal">
        <div className="section-container">
          <div className="mb-10">
            <PropertyCleaningLinks />
            <Link href="/post-renovation-cleaning" className="mt-4 inline-block font-bold underline underline-offset-4">
              השוואה בין שירותי הניקיון לדירה
            </Link>
          </div>
          <div className="grid gap-5 sm:gap-7">
            {rows.map((service, index) => (
              <article
                key={service.key}
                data-service-card={service.key}
                className={`card-lift reveal grid overflow-hidden rounded-[1.5rem] border theme-card sm:rounded-[2rem] lg:grid-cols-[0.42fr_1fr] stagger-${(index % 6) + 1}`}
              >
                {service.key === "window-cleaning" && !service.sharedImages.length ? (
                  <div className="aspect-[16/10] lg:h-full lg:min-h-72">
                    <WindowCleaningVisual compact />
                  </div>
                ) : (
                  <ServiceImageCarousel
                    images={service.sharedImages.map(image => image.src)}
                    imageAlts={Object.fromEntries(service.sharedImages.map(image => [image.src,image.alt]))}
                    imagePositions={Object.fromEntries(service.sharedImages.map(image => [image.src,image.position]))}
                    alt={service.title}
                    fallbackLabel={service.title}
                    className="relative aspect-[16/10] w-full lg:h-full lg:min-h-72"
                    imageClassName="object-cover transition duration-500 group-hover:scale-[1.025]"
                    imagePosition={service.imagePosition}
                    fallbackClassName="from-slate-100 via-white to-cyan-100 text-navy"
                    sizes="(min-width: 1024px) 38vw, 100vw"
                  />
                )}

                <div className="p-5 sm:p-8">
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-turquoise/18 text-turquoise-dark sm:h-14 sm:w-14">
                      <Icon name="sparkles" />
                    </span>
                    <div>
                      <p className="text-sm font-black text-turquoise-dark">
                        פרטי השירות
                      </p>
                      <h2 className="mt-1 text-2xl font-black leading-tight sm:mt-2 sm:text-3xl">
                        {service.title}
                      </h2>
                    </div>
                  </div>

                  <p className="mt-4 text-base leading-7 theme-muted sm:mt-5 sm:text-lg sm:leading-8">
                    {service.key === "air-conditioner-cleaning" ? wallAcMultipleQuote : service.details}
                  </p>

                  <Link
                    href={service.landingPath}
                    aria-label={`מידע נוסף וקבלת הצעת מחיר עבור ${service.title}`}
                    className="btn-primary mt-5 inline-flex sm:mt-7"
                  >
                    לפרטים וקבלת מחיר
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
