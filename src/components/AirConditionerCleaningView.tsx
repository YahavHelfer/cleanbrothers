import { ServiceHero, ServiceIntroduction } from "@/components/ServiceHero";
import { GuideLinks } from "@/components/GuideLinks";
import type { SharedServiceImage } from "@/cms/service-images/model";
import type { ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { SectionHeading } from "@/components/SectionHeading";
import { ServiceImageCarousel } from "@/components/ServiceImageCarousel";
import { businessEntityId } from "@/lib/structured-data";
import { businessConfig } from "@/config/business";
import { acBaseline } from "@/cms/content/special-baseline";
import type { AirConditionerCleaningContent } from "@/cms/content/special-model";
import type { ResolvedMedia } from "@/cms/media/model";
import { specialMedia } from "@/cms/content/special-view";
import { PreviewContact } from "@/cms/content/PreviewContact";
import { AcPromotionContent } from "@/components/AcPromotionContent";
import { serviceRegistry } from "@/content/service-registry";
import { wallAcMultiUnitPrice } from "@/content/local-ac-prices";
import { wallMountedAcServiceAreas } from "@/config/service-areas";

function buildStructuredData(content: AirConditionerCleaningContent) {
  const pageUrl = `${businessConfig.siteUrl}/air-conditioner-cleaning`;

  return {
    service: {
      "@context": "https://schema.org",
      "@type": "Service",
      name: content.copy.heroEyebrow,
      serviceType: "ניקוי מזגנים",
      url: pageUrl,
      description:
        content.serviceDescription,
      provider: { "@id": businessEntityId },
      areaServed: wallMountedAcServiceAreas.map((area) => ({
        "@type": "Place",
        name: area,
      })),
    },
    breadcrumb: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "בית",
          item: businessConfig.siteUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "שירותים",
          item: `${businessConfig.siteUrl}/services`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "ניקוי מזגנים",
          item: pageUrl,
        },
      ],
    },

  };
}

export function AirConditionerCleaningView({ content = acBaseline, media, serviceImages, preview = false, contact, phone, popup, whatsappHref, multipleUnitsHref, phoneHref, bookingHref }: { content?: AirConditionerCleaningContent; media?: ResolvedMedia[]; serviceImages?: SharedServiceImage[]; preview?: boolean; contact?: ReactNode; phone?: ReactNode; popup?: ReactNode; whatsappHref?: string; multipleUnitsHref?: string; phoneHref?: string; bookingHref?: string }) {
  const { trustItems, intentSignals, cleaningAreas, processSteps, faqs, promotion } = content;
  const hero = serviceImages ?? specialMedia(content, "hero", media);
  const includedAreas = cleaningAreas.slice(0, 3).map(area => area.title).join(", ");
  const pricingPackages = [
    { units: 1, label: "מזגן אחד", price: promotion.startingPrice },
    { units: 2, label: "2 מזגנים", price: 2 * wallAcMultiUnitPrice },
    { units: 4, label: "4 מזגנים", price: 4 * wallAcMultiUnitPrice },
  ];
  const structuredData = buildStructuredData(content);

  return (
    <div className="pb-20 sm:pb-0">
      <JsonLd id="ac-cleaning-service-jsonld" data={structuredData.service} />
      <JsonLd id="ac-cleaning-breadcrumb-jsonld" data={structuredData.breadcrumb} />

      <ServiceHero title={content.h1} eyebrow={content.copy.heroEyebrow}
        summary={includedAreas
          ? `שטיפת מזגן עילי בבית הלקוח כוללת ניקוי של החלקים הנגישים: ${includedAreas}.`
          : content.copy.heroDescription}
        breadcrumbs={<nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold text-white/75">
              <ol className="flex flex-wrap gap-2">
                <li><Link href="/">בית</Link></li><li aria-hidden="true">/</li>
                <li><Link href="/services">שירותים</Link></li><li aria-hidden="true">/</li>
                <li aria-current="page">{content.h1}</li>
              </ol>
            </nav>}
        badge={<div className="text-start">
          <p className="font-bold">{promotion.enabled ? promotion.heroLabel : content.copy.pricingEyebrow}</p>
          <p className="mt-1 text-sm font-semibold leading-6">
            {promotion.enabled ? promotion.description : content.copy.pricingDescription}
          </p>
        </div>}
        actions={<>
          <a data-whatsapp-location="hero" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} target="_blank" rel="noreferrer" className="btn-whatsapp inline-flex">
            <Icon name="whatsapp" className="h-5 w-5" />{content.copy.heroCta}
          </a>
          <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="service-call-link"><Icon name="phone" className="h-5 w-5" />{content.copy.callCta}</a>
          <a href="#contact-form" className="service-callback-link">השאירו פרטים לחזרה</a>
          <a href="#ac-pricing" className="service-callback-link">מחיר ניקוי מזגן עילי</a>
        </>}
        media={<div className="reveal stagger-2 relative aspect-[16/11] overflow-hidden rounded-[1.5rem] border border-white/15 bg-navy shadow-2xl sm:rounded-[2rem] lg:aspect-[4/3]">
            <ServiceImageCarousel
              images={hero.map(image => image.src)}
              imageAlts={Object.fromEntries(hero.map((image, index) => [image.src, serviceImages ? image.alt : `${image.alt}, תמונה ${index + 1} מתוך ${hero.length}`]))}
              alt={hero[0]?.alt || content.publicTitle}
              fallbackLabel={content.publicTitle}
              imagePositions={Object.fromEntries((serviceImages || []).map(image => [image.src,image.position]))}
              className="absolute inset-0 h-full w-full"
              imageClassName="object-cover"
              imagePosition="object-[center_38%]"
              sizes="(min-width: 1024px) 46vw, 100vw"
              priority
            />
          </div>}
      />
      {promotion.enabled && (preview ? <aside aria-label="תצוגת המבצע"><AcPromotionContent promotion={promotion} preview /></aside> : popup)}
      <ServiceIntroduction text={content.serviceDescription}>
        <ul className="service-intro-trust">{trustItems.map(item => <li key={item}>{item}</li>)}</ul>
        <nav aria-label="מידע על ניקוי מזגנים" className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold underline underline-offset-4">
          <a href="#ac-included">{content.copy.cleaningTitle}</a>
          <a href="#contact-form">{content.copy.contactTitle}</a>
        </nav>
      </ServiceIntroduction>
      <section className="section-block theme-section-soft">
        <div className="section-container">
          <SectionHeading
            eyebrow={content.copy.signsEyebrow}
            title={content.copy.signsTitle}
            description={content.copy.signsDescription}
            tone="light"
          />
          <div className="mt-6 grid gap-3 sm:mt-9 sm:grid-cols-2 lg:grid-cols-5">
            {intentSignals.map((signal, index) => (
              <article
                key={signal}
                className="card-lift rounded-2xl border theme-card p-4 sm:rounded-3xl sm:p-5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-turquoise/15 text-sm font-black text-turquoise-dark">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-base font-black leading-6">{signal}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="ac-included" className="scroll-mt-24 section-block theme-section-clean">
        <div className="section-container">
          <SectionHeading
            eyebrow={content.copy.cleaningEyebrow}
            title={content.copy.cleaningTitle}
            description={content.copy.cleaningDescription}
            tone="light"
          />
          <div className="mt-6 grid gap-3 sm:mt-9 sm:grid-cols-2 lg:grid-cols-3">
            {cleaningAreas.map((area, index) => (
              <article
                key={area.title}
                className="card-lift rounded-[1.25rem] border theme-card p-4 sm:rounded-[2rem] sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-turquoise/15 font-black text-turquoise-dark">
                    {index + 1}
                  </span>
                  <h3 className="text-lg font-black sm:text-xl">{area.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-7 theme-muted">
                  {area.description}
                </p>
              </article>
            ))}
          </div>
          <p className="theme-glass mx-auto mt-5 max-w-4xl rounded-2xl border px-4 py-3 text-center text-sm font-bold theme-muted">{content.copy.cleaningNote}</p>
        </div>
      </section>

      <section className="theme-section-soft py-8 sm:py-12">
        <div className="section-container">
          <div className="grid gap-4 rounded-[1.5rem] border border-turquoise/25 bg-turquoise/[0.07] p-5 sm:rounded-[2rem] sm:p-8 lg:grid-cols-[auto_1fr] lg:items-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-turquoise/18 text-turquoise-dark">
              <Icon name="shield" />
            </span>
            <div>
              <h2 className="text-2xl font-black sm:text-3xl">{content.copy.technicalTitle}</h2>
              <p className="mt-2 max-w-5xl leading-7 theme-muted sm:text-lg sm:leading-8">{content.copy.technicalDescription}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-block premium-service-section theme-section-contrast">
        <div className="section-container">
          <SectionHeading
            eyebrow={content.copy.processEyebrow}
            title={content.copy.processTitle}
            description={content.copy.processDescription}
          />
          <ol className="mt-6 grid gap-3 sm:mt-9 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((step, index) => (
              <li
                key={step}
                className="card-lift rounded-3xl border theme-inverse-card p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-turquoise font-black text-navy">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-black leading-7 text-white">
                  {step}
                </h3>
              </li>
            ))}
          </ol>
          <div className="mt-6 text-center">
            <a data-whatsapp-location="content" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} className="btn-primary inline-flex">{content.copy.processCta}</a>
          </div>
        </div>
      </section>

      <section id="ac-pricing" aria-labelledby="ac-pricing-title" className="scroll-mt-24 section-block theme-section-soft">
        <div className="section-container">
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <h2 id="ac-pricing-title" className="text-3xl font-black tracking-tight sm:text-4xl">{content.copy.pricingTitle}</h2>
              <p className="mt-2 text-sm leading-6 theme-muted sm:text-base">
                מהזמנת 2 מזגנים באותו ביקור, {wallAcMultiUnitPrice} ₪ למזגן עילי.
              </p>
            </div>

            <ul className="mt-8 grid grid-cols-2 gap-x-2.5 gap-y-4 sm:grid-cols-3 sm:gap-4">
              {pricingPackages.map(({ units, label, price }) => {
                const featured = units === 2;
                return (
                  <li key={units} className={`theme-card relative flex min-w-0 flex-col items-center rounded-3xl border px-2.5 pb-4 pt-6 text-center sm:p-6 ${featured ? "ring-1 ring-blue-500" : ""}`}>
                    {featured && (
                      <span className="absolute -top-3 rounded-full bg-blue-700 px-3 py-1 text-xs font-black text-white">
                        מחיר מוזל
                      </span>
                    )}
                    <div aria-hidden="true" className="relative mb-4 h-10 w-16 sm:h-12 sm:w-[5.25rem]">
                      <div className="relative h-6 rounded-lg border border-sky-200 bg-gradient-to-b from-white to-sky-100 shadow-[0_4px_10px_#3b82f633] sm:h-7">
                        <div className="absolute end-2 top-1.5 h-1 w-1 rounded-full bg-blue-400" />
                        <div className="absolute inset-x-1 bottom-1 h-1.5 rounded-full bg-gradient-to-r from-sky-400 to-blue-700" />
                      </div>
                      <div className="absolute inset-x-3 bottom-0 flex justify-around">
                        {[1, 2, 3].map((line) => (
                          <span key={line} className="h-3 w-1 rotate-12 rounded-full bg-gradient-to-b from-sky-400 to-transparent" />
                        ))}
                      </div>
                    </div>
                    <h3 className="text-sm font-black sm:text-lg">{label}</h3>
                    <p className="mt-1 text-3xl font-black tabular-nums sm:text-4xl">
                      {price} <span className="text-lg">₪</span>
                    </p>
                    <p className="mt-1 text-xs font-bold theme-muted sm:text-sm">
                      {units === 1 ? "מזגן עילי" : `${wallAcMultiUnitPrice} ₪ למזגן`}
                    </p>
                    <a
                      data-whatsapp-location="quote"
                      href={preview ? undefined : units === 1 ? whatsappHref : multipleUnitsHref ?? whatsappHref}
                      aria-disabled={preview || undefined}
                      aria-label={`תיאום בוואטסאפ — ${label}`}
                      className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full border px-1.5 py-2 text-center text-xs font-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm ${featured ? "border-green-700 bg-green-700 text-white hover:bg-green-800" : "border-sky-200 bg-sky-50 text-sky-950 hover:bg-sky-100"}`}
                    >
                      <Icon name="whatsapp" className="h-4 w-4 shrink-0" />
                      תיאום בוואטסאפ
                    </a>
                  </li>
                );
              })}
            </ul>
            {promotion.enabled && promotion.bundleEnabled && (
              <p className="mt-4 text-center font-black">מנקים 5 מזגנים? המזגן ה־6 עלינו.</p>
            )}
            <p className="mt-4 text-center text-xs leading-5 theme-muted sm:text-sm">
              {promotion.priceTerms}{promotion.enabled && promotion.bundleEnabled ? ` ${promotion.bundleTerms}` : ""}
            </p>
          </div>
          <div className="mx-auto mt-8 max-w-4xl rounded-[1.5rem] border border-turquoise/25 bg-[radial-gradient(circle_at_85%_0%,_rgba(39,211,195,0.16),_transparent_45%)] p-5 sm:rounded-[2rem] sm:p-8">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.multipleEyebrow}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight">{content.copy.multipleTitle}</h2>
            <p className="mt-4 leading-7 theme-muted sm:text-lg sm:leading-8">{content.copy.multipleDescription}</p>
            <a href={preview ? undefined : multipleUnitsHref} aria-disabled={preview || undefined} className="btn-secondary mt-5 inline-flex">{content.copy.multipleCta}</a>
          </div>
        </div>
      </section>

      <section className="section-block theme-section-clean">
        <div className="section-container grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <SectionHeading
            align="start"
            eyebrow={content.copy.areasEyebrow}
            title={content.copy.areasTitle}
            description="שלחו את שם היישוב לבדיקת זמינות."
            tone="light"
          />
          <div className="flex flex-wrap gap-2" aria-label="אזורי שירות לניקוי מזגנים">
            {wallMountedAcServiceAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-turquoise/20 bg-turquoise/[0.08] px-3 py-2 text-sm font-black"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block theme-section-soft">
        <div className="section-container max-w-4xl">
          <SectionHeading
            eyebrow={content.copy.faqEyebrow}
            title={content.copy.faqTitle}
            tone="light"
          />
          <div className="mt-6 grid gap-3 sm:mt-9">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border theme-card p-4 open:border-turquoise/40 sm:p-5"
              >
                <summary className="cursor-pointer list-none font-black focus:ring-2 focus:ring-turquoise">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}
                    <span
                      aria-hidden="true"
                      className="text-2xl text-turquoise-dark transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 border-t border-[var(--card-border)] pt-3 leading-7 theme-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {!preview ? <GuideLinks /> : null}
      <section
        id="contact-form"
        className="scroll-mt-24 section-block theme-section-clean pb-28 sm:pb-20"
      >
        <div className="section-container grid items-start gap-7 lg:grid-cols-[0.78fr_1.22fr] lg:gap-10">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.contactEyebrow}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.copy.contactTitle}</h2>
            <p className="mt-4 leading-7 theme-muted sm:text-lg sm:leading-8">{content.copy.contactDescription}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a data-whatsapp-location="contact" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} className="btn-primary inline-flex">{content.copy.contactCta}</a>
              <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="btn-secondary inline-flex">{content.copy.callPrefix}{phone ?? businessConfig.phoneDisplay}
              </a>
            </div>
          </div>
          {contact ?? <PreviewContact serviceName={serviceRegistry["air-conditioner-cleaning"].crmName} />}
        </div>
      </section>

      <div
        aria-label="פעולות מהירות לניקוי מזגן"
        className="mobile-service-actions fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-navy/96 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_rgba(8,19,31,0.22)] backdrop-blur sm:hidden"
      >
        <div className={`mx-auto grid max-w-md gap-2 ${bookingHref ? "grid-cols-[1fr_1.25fr_1fr]" : "grid-cols-2"}`}>
          <a
            data-whatsapp-location="sticky" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined}
            className="flex min-h-12 items-center justify-center rounded-xl bg-[#22c55e] px-2 text-center text-xs font-black text-white focus:ring-2 focus:ring-white"
          >{content.copy.contactCta}</a>
          {bookingHref && (
            <Link
              href={bookingHref}
              className="flex min-h-12 items-center justify-center rounded-xl bg-sky-700 px-1 text-center text-xs font-black leading-4 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              הזמנת ניקוי אונליין
            </Link>
          )}
          <a
            href={preview ? undefined : phoneHref} aria-disabled={preview || undefined}
            className="flex min-h-12 items-center justify-center rounded-xl border border-white/25 px-2 text-center text-xs font-black text-white focus:ring-2 focus:ring-turquoise"
          >{content.copy.callCta}</a>
        </div>
      </div>

      <div className="theme-section-clean pb-6 text-center text-sm theme-muted sm:pb-8">
        <Link href="/services" className="font-black text-turquoise-dark hover:underline">{content.copy.servicesCta}</Link>
      </div>
    </div>
  );
}
