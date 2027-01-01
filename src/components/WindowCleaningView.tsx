import {ServiceCover,QuoteBrief} from "./ServiceBrief";
import { heroAvifSrcSet } from "@/cms/media/hero-variants";
import { ServiceAreas, serviceAreasContent } from "@/sections/ServiceAreas";
import { ServiceHero, ServiceIntroduction } from "@/components/ServiceHero";
import type { SharedServiceImage } from "@/cms/service-images/model";
import type { ReactNode } from "react";
import Image from "next/image";
import { windowBaseline } from "@/cms/content/special-baseline";
import type { WindowCleaningContent } from "@/cms/content/special-model";
import type { ResolvedMedia } from "@/cms/media/model";
import { specialMedia } from "@/cms/content/special-view";
import { PreviewContact } from "@/cms/content/PreviewContact";
import { serviceRegistry } from "@/content/service-registry";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { WindowCleaningVisual } from "@/components/WindowCleaningVisual";
import { businessEntityId } from "@/lib/structured-data";
import { businessConfig } from "@/config/business";

const path = "/window-cleaning";
const pageUrl = `${businessConfig.siteUrl}${path}`;
const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "דף הבית", item: businessConfig.siteUrl },
    { "@type": "ListItem", position: 2, name: "שירותים", item: `${businessConfig.siteUrl}/services` },
    { "@type": "ListItem", position: 3, name: "ניקוי חלונות", item: pageUrl },
  ],
};

export function WindowCleaningView({ content = windowBaseline, media, serviceImages, preview = false, contact, phone, whatsappHref, phoneHref }: {content?: WindowCleaningContent; media?: ResolvedMedia[]; serviceImages?: SharedServiceImage[]; preview?: boolean; contact?: ReactNode; phone?: ReactNode; popup?: ReactNode; whatsappHref?: string; multipleUnitsHref?: string; phoneHref?: string}) {
 const { includedItems, propertyTypes, process, faqs } = content;
 const hero = (serviceImages ?? specialMedia(content, "hero", media))[0];
 const heroSizes = "(min-width: 1024px) 42vw, (min-width: 640px) 576px, 100vw";
 const heroSources = hero && heroAvifSrcSet(hero.src);
const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: content.h1,
  description: content.seoDescription,
  url: pageUrl,
  serviceType: "ניקוי חלונות",
  provider: { "@id": businessEntityId },
};


  return (
    <div className="pb-20 sm:pb-0">
      <JsonLd id="window-cleaning-breadcrumb-jsonld" data={breadcrumbJsonLd} />
      <JsonLd id="window-cleaning-service-jsonld" data={serviceJsonLd} />

      {!preview ? <>
        <ServiceCover path={path} title={content.h1} wa={whatsappHref} phone={phoneHref}/>
        <QuoteBrief path={path} whatsappHref={whatsappHref}/>
        <div className="section-container cb-more">
          <nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold theme-muted"><Link href="/">דף הבית</Link> / <Link href="/services">שירותים</Link> / ניקוי חלונות</nav>
          <p>אנחנו מנקים את הזכוכית, המסגרות והמסילות בחלונות שאפשר להגיע אליהם בבטחה. אם תרצו שננקה גם תריסים ורשתות, נבדוק מראש את מצבם ואת הגישה אליהם.</p>
        </div>
      </>:<ServiceHero title={content.h1} eyebrow={content.copy.heroEyebrow}
        summary="אנחנו מנקים את הזכוכית, המסגרות והמסילות בחלונות שאפשר להגיע אליהם בבטחה. אם תרצו שננקה גם תריסים ורשתות, נבדוק מראש את מצבם ואת הגישה אליהם."
        breadcrumbs={<nav aria-label="פירורי לחם" className="mb-7 text-sm font-bold text-white/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">דף הבית</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/services" className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">שירותים</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-turquoise">ניקוי חלונות</li>
            </ol>
          </nav>}
        actions={<>
          <a data-whatsapp-location="hero" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} className="btn-whatsapp inline-flex"><Icon name="whatsapp" className="h-5 w-5" />שלחו תמונת חלונות להצעת מחיר</a>
          <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="service-call-link"><Icon name="phone" className="h-5 w-5" />{phone ?? "055-957-7731"}</a>
          <a href="#contact-form" className="service-callback-link">השאירו שם וטלפון ונחזור אליכם</a>
        </>}
        media={<div className="reveal stagger-2 mx-auto w-full max-w-xl">
              {hero ? (
                <picture>
                  {heroSources && <source type="image/avif" srcSet={heroSources} sizes={heroSizes} />}
                  <Image
                    unoptimized={hero.src.startsWith("/admin/media/file/") || hero.src.startsWith("/cms-media/")}
                    src={hero.src}
                    alt={hero.alt}
                    width={900}
                    height={900}
                    sizes={heroSizes}
                    loading="eager"
                    fetchPriority="high"
                    className={`h-full w-full object-cover ${serviceImages?.[0]?.position || "object-center"}`}
                  />
                </picture>
              ) : <WindowCleaningVisual />}
            </div>}
      />}
      <ServiceIntroduction text={content.copy.heroDescription} />
      <section className="section-block theme-section-clean">
        <div className="section-container grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <div>
            <p className="text-sm font-black text-turquoise-dark">{content.copy.includedEyebrow}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.copy.includedTitle}</h2>
            <p className="mt-4 text-base leading-8 theme-muted">{content.copy.includedDescription}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {includedItems.map((item) => (
              <li key={item} className="flex items-center gap-3 rounded-2xl border theme-card p-4 font-black">
                <Icon name="check" className="h-5 w-5 shrink-0 text-turquoise-dark" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-block theme-section-soft">
        <div className="section-container">
          <p className="text-sm font-black text-turquoise-dark">{content.copy.propertyEyebrow}</p>
          <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.copy.propertyTitle}</h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3 sm:mt-10">
            {propertyTypes.map((item) => (
              <article key={item.title} className="card-lift rounded-3xl border theme-card p-5 sm:p-6">
                <Icon name="sparkles" className="h-7 w-7 text-turquoise-dark" />
                <h3 className="mt-4 text-xl font-black">{item.title}</h3>
                <p className="mt-3 leading-7 theme-muted">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-block premium-service-section theme-section-contrast">
        <div className="section-container">
          <p className="text-sm font-black text-turquoise">{content.copy.processEyebrow}</p>
          <h2 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">{content.copy.processTitle}</h2>
          <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:mt-10">
            {process.map((step, index) => (
              <li key={step} className="card-lift rounded-3xl border theme-inverse-card p-5 sm:p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-turquoise font-black text-navy">{index + 1}</span>
                <h3 className="mt-5 text-lg font-black leading-7 text-white">{step}</h3>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-block theme-section-clean">
        <div className="section-container grid gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="rounded-[2rem] border theme-card p-6 sm:p-8">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.audienceEyebrow}</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">{content.copy.audienceTitle}</h2>
            <p className="mt-4 leading-8 theme-muted">{content.copy.audienceDescription}</p>
          </div>
          <div className="rounded-[2rem] border border-turquoise/30 bg-turquoise/10 p-6 sm:p-8">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.safetyEyebrow}</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">{content.copy.safetyTitle}</h2>
            <p className="mt-4 leading-8 theme-muted">{content.copy.safetyDescription}</p>
          </div>
        </div>
      </section>

      <section className="section-block theme-section-soft">
        <div className="section-container max-w-4xl">
          <p className="text-sm font-black text-turquoise-dark">{content.copy.faqEyebrow}</p>
          <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.copy.faqTitle}</h2>
          <div className="mt-7 grid gap-3 sm:mt-10">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border theme-card p-5 open:border-turquoise/40">
                <summary className="cursor-pointer list-none font-black focus:ring-2 focus:ring-turquoise">
                  <span className="flex items-center justify-between gap-4">{faq.question}<span aria-hidden="true" className="text-2xl text-turquoise-dark transition group-open:rotate-45">+</span></span>
                </summary>
                <p className="mt-3 border-t border-[var(--card-border)] pt-3 leading-7 theme-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <ServiceAreas content={{ ...serviceAreasContent, title: "אזורי שירות לניקוי חלונות" }} />

      <section id="contact-form" className="scroll-mt-24 section-block theme-section-clean pb-28 sm:pb-20">
        <div className="section-container grid items-start gap-7 lg:grid-cols-[0.78fr_1.22fr] lg:gap-10">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-black text-turquoise-dark">{content.copy.contactEyebrow}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.copy.contactTitle}</h2>
            <p className="mt-4 text-base leading-8 theme-muted">{content.copy.contactDescription}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a data-whatsapp-location="contact" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} className="btn-primary inline-flex">{content.copy.heroCta}</a>
              <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="btn-secondary inline-flex">{content.copy.callPrefix}{phone ?? "055-957-7731"}</a>
            </div>
          </div>
          {contact ?? <PreviewContact serviceName={serviceRegistry["window-cleaning"].crmName} />}
        </div>
      </section>

      <div aria-label="פעולות מהירות עבור ניקוי חלונות" className="mobile-service-actions fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-navy/96 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_rgba(8,19,31,0.22)] backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <a data-whatsapp-location="sticky" href={preview ? undefined : whatsappHref} aria-disabled={preview || undefined} className="flex min-h-11 items-center justify-center rounded-xl bg-[#22c55e] px-2 text-center text-xs font-black text-white focus:ring-2 focus:ring-white">WhatsApp</a>
          <a href={preview ? undefined : phoneHref} aria-disabled={preview || undefined} className="flex min-h-11 items-center justify-center rounded-xl border border-white/25 px-2 text-center text-xs font-black text-white focus:ring-2 focus:ring-turquoise">{content.copy.callCta}</a>
          <a href="#contact-form" className="flex min-h-11 items-center justify-center rounded-xl bg-turquoise px-2 text-center text-xs font-black text-navy focus:ring-2 focus:ring-white">{content.copy.quoteCta}</a>
        </div>
      </div>
    </div>
  );
}
