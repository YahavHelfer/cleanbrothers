import { ServiceProof } from "./ServiceProof";
import { Suspense } from "react";
import { BeforeAfterCard } from "./BeforeAfterCard";
import { AcPartsComparison } from "./AcPartsComparison";
import { CleaningFilm } from "./CleaningFilm";
import { MoreReading } from "./LocalServiceLinks";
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
import { wallAcPackagePrices as prices } from "@/content/local-ac-prices";
import { PublishedAcCityLinks } from "@/components/PublishedAcCityLinks";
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

export function AirConditionerCleaningView({ content = acBaseline, media, serviceImages, preview = false, contact, phone, popup, whatsappHref, multipleUnitsHref, phoneHref, bookingHref, tour }: { tour?: ReactNode; content?: AirConditionerCleaningContent; media?: ResolvedMedia[]; serviceImages?: SharedServiceImage[]; preview?: boolean; contact?: ReactNode; phone?: ReactNode; popup?: ReactNode; whatsappHref?: string; multipleUnitsHref?: string; phoneHref?: string; bookingHref?: string }) {
  const { trustItems, intentSignals, cleaningAreas, processSteps, faqs, promotion } = content;
  const hero = serviceImages ?? specialMedia(content, "hero", media);
  const includedAreas = cleaningAreas.slice(0, 3).map(area => area.title).join(", ");
  const structuredData = buildStructuredData(content);

  return (
    <div className="pb-20 sm:pb-0">
      <JsonLd id="ac-cleaning-service-jsonld" data={structuredData.service} />
      <JsonLd id="ac-cleaning-breadcrumb-jsonld" data={structuredData.breadcrumb} />

      <ServiceHero title={content.h1} eyebrow={content.copy.heroEyebrow}
        summary={includedAreas
          ? `אנחנו פותחים את הכיסוי של המזגן העילי ומנקים אבק ולכלוך מהחלקים הנגישים ביחידה שבתוך הבית, ובהם ${includedAreas}.`
          : content.copy.heroDescription}
        breadcrumbs={<nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold text-white/75">
              <ol className="flex flex-wrap gap-2">
                <li><Link href="/">בית</Link></li><li aria-hidden="true">/</li>
                <li><Link href="/services">שירותים</Link></li><li aria-hidden="true">/</li>
                <li aria-current="page">{content.h1}</li>
              </ol>
            </nav>}
        badge={promotion.enabled && promotion.bundleEnabled ? promotion.description : undefined}
        actions={<>
          <section id="ac-pricing" aria-labelledby="ac-pricing-title" className="col-span-full w-full scroll-mt-24">
            <h2 id="ac-pricing-title" className="text-base font-black">מחירון ניקוי מזגנים עיליים · כולל מע״מ</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 text-center">
              <a data-whatsapp-location="quote" aria-label="תיאום בוואטסאפ — מזגן אחד" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined}
                className="theme-card rounded-2xl border p-2 text-sm font-bold">
                מזגן אחד<strong className="block text-2xl">{prices[1]} ₪</strong>
                <span className="text-xs underline">תיאום בוואטסאפ</span>
              </a>
              <a data-whatsapp-location="quote" aria-label="תיאום בוואטסאפ — 2 מזגנים" href={preview ? undefined : multipleUnitsHref ?? whatsappHref} aria-disabled={preview || undefined}
                className="rounded-2xl bg-sky-900 p-2 text-sm font-bold text-white">
                2 מזגנים באותו ביקור<strong className="block text-2xl">{prices[2]} ₪</strong>
                <span className="text-xs underline">תיאום בוואטסאפ</span>
              </a>
            </div>
            <p className="mt-2 text-center text-sm font-bold">חוסכים {2 * prices[1] - prices[2]} שקלים לעומת שתי הזמנות נפרדות</p>
            <dl className="mt-2 grid grid-cols-3 gap-1 text-center text-sm">
              {([3, 4, 5, 6, 7, 8] as const).map(n => (
                <div className="theme-card rounded-xl border py-1" key={n}>
                  <dt>{n} מזגנים</dt>
                  <dd className="font-black tabular-nums">{prices[n].toLocaleString("he-IL")} ₪</dd>
                </div>
              ))}
            </dl>
          </section>
        <div className={`col-span-full grid w-full gap-2 ${bookingHref ? "grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)]" : "grid-cols-2"}`}>
          <a data-whatsapp-location="hero" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} target="_blank" rel="noreferrer" className="btn-whatsapp justify-center text-center">
            <Icon name="whatsapp" className="hidden h-5 w-5 shrink-0 xl:block" /><span>וואטסאפ</span>
          </a>
          {bookingHref && <Link aria-label="הזמנה אונליין – בחירת כמות ומועד" href={bookingHref} className="flex items-center justify-center rounded-full bg-sky-700 px-2 text-center font-black text-white hover:bg-sky-800">הזמנה אונליין</Link>}
          <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="service-call-link text-center"><Icon name="phone" className="hidden h-5 w-5 shrink-0 xl:block" />{content.copy.callCta}</a>
        </div>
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
      {!preview && <Suspense fallback={null}><ServiceProof kind="ac"/></Suspense>}
      {!preview && tour}
      <ServiceIntroduction text={content.serviceDescription}>
        <ul className="service-intro-trust">{trustItems.map(item => <li key={item}>{item}</li>)}</ul>
        <nav aria-label="מידע על ניקוי מזגנים" className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold underline underline-offset-4">
          {!preview && <a href="#ac-results">לפני ואחרי הניקוי</a>}
          <a href="#ac-included">{content.copy.cleaningTitle}</a>
          <a href="#ac-pricing">מחיר ניקוי מזגנים</a>
          <a href="#contact-form">{content.copy.contactTitle}</a>
        </nav>
        {!preview && <p className="mt-4 text-sm leading-7 theme-muted">יש לכם תריסי מיזוג בכמה חדרים שמחוברים ליחידה אחת? עברו לעמוד <Link href="/mini-central-air-conditioner-cleaning" prefetch={false} className="font-bold underline underline-offset-4">ניקוי מזגן מיני מרכזי</Link> כדי לבדוק מה אפשר לנקות לפי הגישה למערכת.</p>}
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

      {!preview && <div className="mx-auto max-w-xl px-4 py-6">
        <BeforeAfterCard title="סוללת המזגן לפני הניקוי ואחריו" variant="gallery"
          description="גררו את המחוון להשוואה. בצילום הראשון המסגרת במקומה ובשני היא מפורקת, כך שאפשר לראות את הסוללה מקרוב."
          beforeImage="/images/before-after/ac-before.webp" afterImage="/images/before-after/ac-after.webp"/>
      </div>}
      {!preview && <><AcPartsComparison /><CleaningFilm service="ac-results" /></>}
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
            description={bookingHref ? "בהזמנה אונליין בוחרים את מספר המזגנים, רואים מחיר ובוחרים חלון הגעה. הצוות בודק את הפרטים ושולח אישור סופי. אפשר גם לתאם בוואטסאפ." : content.copy.processDescription}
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

      <section className="section-block theme-section-soft">
        <div className="section-container">
          <p className="text-center text-sm theme-muted">{promotion.priceTerms}</p>
          <a data-whatsapp-location="quote" href={preview ? undefined : multipleUnitsHref ?? whatsappHref} aria-disabled={preview || undefined} className="mx-auto mt-3 block w-fit font-bold underline">תיאום ניקוי 4 מזגנים בוואטסאפ</a>
          <div className="mx-auto mt-8 max-w-4xl rounded-[1.5rem] border border-turquoise/25 bg-[radial-gradient(circle_at_85%_0%,_rgba(39,211,195,0.16),_transparent_45%)] p-5 sm:rounded-[2rem] sm:p-8">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.multipleEyebrow}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight">{content.copy.multipleTitle}</h2>
            <p className="mt-4 leading-7 theme-muted sm:text-lg sm:leading-8">{content.copy.multipleDescription}</p>
            <a href={preview ? undefined : multipleUnitsHref} aria-disabled={preview || undefined} className="btn-secondary mt-5 inline-flex">{content.copy.multipleCta}</a>
          </div>
        </div>
      </section>

      <section className="section-block theme-section-clean">
        <div className="section-container">
          <SectionHeading
            align="start"
            eyebrow={content.copy.areasEyebrow}
            title={content.copy.areasTitle}
            description={content.copy.areasDescription}
            tone="light"
          />
          <PublishedAcCityLinks preview={preview} />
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

      {!preview && <><section className="section-container py-5">
        <h2 className="text-2xl font-black">מתי שטיפת הפילטרים לא מספיקה?</h2>
        <p className="my-3 max-w-3xl leading-8">אם הריח חוזר גם כשהפילטרים נקיים, כדאי לבדוק את סוללת המאייד ואת המאיץ. ציינו את הדגם אם הוא ידוע וצלמו את המזגן מבחוץ. נבדוק אילו חלקים נגישים לניקוי עמוק ומה מצריך בדיקה של טכנאי.</p>
        <h2 className="mt-5 text-2xl font-black">מחפשים ניקוי וחיטוי מזגנים?</h2>
        <p className="my-3 max-w-3xl leading-8">ניקוי עמוק מסיר לכלוך מחלקי המזגן הנגישים. אם חשוב לכם גם חיטוי, ציינו זאת <a className="font-bold underline underline-offset-4" href="#contact-form">בבקשה להצעת מחיר</a>. נבדוק מה מתאים לדגם שלכם ונפרט מראש מה כלול בטיפול. אין התחייבות לחיטוי מלא או להסרת כל ריח.</p>
        <MoreReading topic="mini"/>
        <Link href="/cassette-air-conditioner-cleaning" className="block py-3 font-bold underline underline-offset-4">מזגן שקוע בתקרה? כך מזהים ומנקים מזגן קסטה</Link>
        <Link href="/business-ac-cleaning" className="inline-block py-3 font-bold underline underline-offset-4">תיאום ניקוי של כמה מזגנים במשרד או בעסק</Link>
      </section><GuideLinks /></>}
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
          >ווטסאפ</a>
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
