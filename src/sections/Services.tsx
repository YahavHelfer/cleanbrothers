import { wallAcMultipleQuote } from "@/content/local-ac-prices";
import { PropertyCleaningLinks } from "@/components/PropertyCleaningLinks";
import { ServiceImageCarousel } from "@/components/ServiceImageCarousel";
import { SectionHeading } from "@/components/SectionHeading";
import { WindowCleaningVisual } from "@/components/WindowCleaningVisual";
import Link from "next/link";
import { getWhatsAppMessage, resolveWhatsAppService } from "@/lib/whatsapp-messages";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { baselineServiceImages, type HomeServiceCard } from "@/cms/home/service-card-images";
import type { BlockMedia } from "@/cms/pages/PageBlocksView";
import { services } from "@/data/site";

const primaryServiceTitles = new Set([
  "ניקוי מזגנים",
  "ניקוי ספות",
  "ניקוי מזרנים",
  "ניקוי שטיחים",
  "ניקוי ריפודי רכב",
  "ניקוי חלונות",
]);

const primaryServicesBaseline = services.filter(service => primaryServiceTitles.has(service.title));
export const servicesContent = {
  eyebrow: "השירותים המרכזיים",
  title: "שירותי ניקיון מקצועיים לבית, לעסק ולרכב",
  mobileDescription: "ספות, מזרנים, שטיחים, רכבים, מזגנים וחלונות. שולחים תמונה ומקבלים הערכה.",
  description: "ניקוי ספות, מזרנים, שטיחים, ריפודי רכב, מזגנים וחלונות. בוחרים את השירות המתאים, שולחים תמונה בוואטסאפ ומקבלים הערכת מחיר ברורה.",
  serviceKeys: primaryServicesBaseline.map(service => service.landingPath.slice(1)),
  cards: Object.fromEntries(primaryServicesBaseline.map(service => [service.landingPath.slice(1), {
    title: service.title, benefit: service.benefit, description: service.description,
    images: baselineServiceImages(service.landingPath.slice(1)),
  }])) as Record<string, HomeServiceCard>,
  note: "בנוסף: ניקוי כורסאות, כיסאות וריפודים עדינים.",
};

function ServiceAccentIcon({ title }: { title: string }) {
  const isAirConditioner = title === "ניקוי מזגנים";

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-turquoise/14 text-turquoise-dark ring-1 ring-turquoise/20 sm:h-12 sm:w-12">
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {isAirConditioner ? (
          <>
            <path
              d="M5.5 6.5h13A2.5 2.5 0 0 1 21 9v3.2a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 12.2V9a2.5 2.5 0 0 1 2.5-2.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M6.5 10.2h11M7.5 17c1.2.9 2.4.9 3.6 0M12.2 18.7c1.2.9 2.4.9 3.6 0M16 17c.9.7 1.8.8 2.7.3"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M12 4.5l1.35 3.85L17.2 9.7l-3.85 1.35L12 14.9l-1.35-3.85L6.8 9.7l3.85-1.35L12 4.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M6 16.5h.01M9 19h.01M15.5 18.5h.01M18.5 15.5h.01"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </span>
  );
}

export function Services({ content = servicesContent, media = {}, preview = false }: { content?: typeof servicesContent; media?: BlockMedia; preview?: boolean } = {}) {
  const primaryServices = content.serviceKeys.filter(key => key !== "post-renovation-cleaning").map(key => {
    const service = services.find(row => row.landingPath === `/${key}`);
    const copy = content.cards[key];
    if (!service || !copy) throw new Error("Unsupported homepage service identity");
    const images = copy.images.map(image => {
      const src = media[image.versionId]?.src;
      if (!src) throw new Error("Homepage service image unavailable");
      return { ...image, src };
    });
    return { ...service, ...copy, images: images.map(image => image.src),
      imageAlts: Object.fromEntries(images.map(image => [image.src, image.alt])),
      imagePositions: Object.fromEntries(images.map(image => [image.src, image.position])),
    };
  });

  return (
    <section
      id="services"
      className="reveal theme-section-clean py-9 sm:py-18 lg:py-20"
    >
      <div className="section-container">
        <SectionHeading
          eyebrow={content.eyebrow}
          title={content.title}
          mobileDescription={content.mobileDescription}
          description={content.description}
          tone="light"
        />

        <div className="mt-5 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          {primaryServices.map((service, index) => (
            <article
              key={service.landingPath}
              data-service-card={service.landingPath.slice(1)}
              className={`premium-service-card card-lift reveal group overflow-hidden rounded-[2rem] border theme-card hover:border-turquoise/35 hover:shadow-turquoise/10 stagger-${index + 1}`}
            >
              <div className="relative">
                {service.landingPath === "/window-cleaning" && !service.images.length ? (
                  <div className="aspect-[16/10] sm:aspect-[4/3]">
                    <WindowCleaningVisual compact />
                  </div>
                ) : (
                  <ServiceImageCarousel
                    images={service.landingPath === "/mini-central-air-conditioner-cleaning" && service.images.length===1 && service.images[0]==="/images/services/Air-conditioner-cleaning4.JPG" ? ["/mini/service.webp"] : service.images}
                    imageAlts={service.landingPath === "/mini-central-air-conditioner-cleaning" && service.images.length===1 && service.images[0]==="/images/services/Air-conditioner-cleaning4.JPG" ? {"/mini/service.webp":"המחשת AI של פתח השירות במיני מרכזי"} : service.imageAlts}
                    alt={service.title}
                    fallbackLabel={service.title}
                    className="image-reveal relative aspect-[16/10] w-full sm:aspect-[4/3]"
                    imageClassName="object-cover transition duration-500 group-hover:scale-105"
                    imagePosition={service.imagePosition}
                    imagePositions={service.imagePositions}
                    fallbackClassName="from-surface-soft via-white to-cyan-100 text-navy"
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/24 via-transparent to-turquoise/8" />
              </div>

              <div className="p-3.5 sm:p-7">
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <ServiceAccentIcon title={service.title} />
                  <div>
                    <p className="text-xs font-black leading-5 text-turquoise-dark sm:text-sm sm:leading-normal">
                      {service.benefit}
                    </p>
                    <h3 className="mt-1.5 text-xl font-black leading-tight sm:mt-3 sm:text-3xl">
                      {service.title}
                    </h3>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-6 theme-muted sm:mt-3 sm:text-base sm:leading-8">
                  {service.landingPath === "/air-conditioner-cleaning" ? wallAcMultipleQuote : service.description}
                </p>

                <div className="service-card-actions"><Link
                  href={service.landingPath}
                  aria-label={`לפרטים נוספים על ${service.title}`}
                  className="btn-primary mt-3 inline-flex min-h-10 px-4 py-2 text-xs sm:mt-6 sm:min-h-12 sm:px-7 sm:py-3.5 sm:text-base"
                >
                  לפרטים נוספים
                </Link>
                <a aria-disabled={preview || undefined} data-whatsapp-location="service_card" href={preview ? undefined : getWhatsAppLink(getWhatsAppMessage(resolveWhatsAppService(service.landingPath)))} className="service-quote-link" aria-label={`הצעת מחיר בוואטסאפ עבור ${service.title}`}>הצעת מחיר <span aria-hidden="true">↗</span></a></div>
                <p className="mt-2 hidden text-xs font-bold theme-muted sm:mt-3 sm:block">
                  אפשר לשלוח תמונה ולקבל הערכת מחיר ללא התחייבות.
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10"><PropertyCleaningLinks preview={preview} /></div>

        <p className="theme-glass mx-auto mt-5 max-w-3xl rounded-2xl border px-4 py-3 text-center text-sm font-bold theme-muted sm:mt-7 sm:rounded-full sm:px-5">
          {content.note}
        </p>
      </div>
    </section>
  );
}
