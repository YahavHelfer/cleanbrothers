import {sofaStartingPrice} from "@/content/upholstery-prices";
import {guideFor,ServiceCover,QuoteBrief} from "./ServiceBrief";
import {MattressQuote} from "./MattressQuote";
import {LeadHero} from "@/components/LeadHero";
import { ApartmentReveal } from "./ApartmentReveal";
import { ApartmentComparison } from "./ApartmentComparison";
import { ServiceProof } from "./ServiceProof";
import { Suspense } from "react";
import { CleaningFilm } from "./CleaningFilm";
import { ServiceResources } from "./LocalServiceLinks";
import { getPropertyPriceBand,propertyCleaningPrices,formatPropertyStartingPrice } from "@/content/property-cleaning-pricing";
import { ServiceHero, ServiceIntroduction } from "@/components/ServiceHero";
import { GuideLinks } from "@/components/GuideLinks";
import { miniCentralServiceAreas, sofaServiceAreas, propertyServiceAreas } from "@/config/service-areas";
import { ServiceAreas, serviceAreasContent } from "@/sections/ServiceAreas";
import { getPropertyCleaningService } from "@/content/property-cleaning-services";
import type { WhatsAppService } from "@/lib/whatsapp-messages";
import { PropertyCleaningDetails } from "@/components/PropertyCleaningDetails";
import { PropertyCleaningPricing } from "@/components/PropertyCleaningPricing";
import { isSiteReview } from "@/lib/site-review";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BeforeAfterCard } from "@/components/BeforeAfterCard";
import { Icon } from "@/components/Icon";
import { SectionHeading } from "@/components/SectionHeading";
import { ServiceImageCarousel } from "@/components/ServiceImageCarousel";
import { acDuctCleaningPrice, miniCentralStartingPrice } from "@/content/local-ac-prices";
import type { ServiceLandingConfig } from "@/content/service-landing";
import { getPrimaryServiceImage, getServiceImages } from "@/lib/service-images";

function DisabledLink({ children, className }: { children: ReactNode; className?: string; href: string }) {
  return <span className={className} aria-disabled="true">{children}</span>;
}

// Presentation only. Public behavior is injected by ServiceLandingPage; the
// authenticated preview imports this module without marketing dependencies.
const trustItems = [
  "שירות מקצועי ואמין",
  "עסק של מילואימניקים",
  "הגעה עד לבית הלקוח",
  "מענה מהיר",
  "בדיקת זמינות לפי היישוב",
];

const serviceScopeCopy: Record<string, string> = {
  "/sofa-cleaning": "אנחנו בודקים את סוג הבד, מטפלים בכתמים ושואבים מהריפוד את הלכלוך שהצטבר.",
  "/mattress-cleaning": "אנחנו שואבים אבק מפני המזרן ומטפלים בכתמים בחומר שמתאים לבד.",
  "/carpet-cleaning": "אנחנו שואבים את השטיח ומטפלים בלכלוך ובכתמים לפי סוג הסיבים. בשטיח עדין נבדוק קודם איזו שיטת ניקוי מתאימה לו.",
  "/armchair-chair-cleaning": "אנחנו מנקים את ריפוד המושב והמשענת בכורסאות, בכיסאות אוכל ובכיסאות משרדיים. לפני הניקוי בודקים את סוג הבד ומתאימים את החומר לכתמים שעליו.",
  "/delicate-upholstery-cleaning": "בריפוד עדין אנחנו בודקים את הוראות היצרן ומנסים את חומר הניקוי באזור נסתר. לפי תגובת הבד נחליט איך לנקות את הריפוד ולטפל בכתמים.",
};

const serviceQuoteCopy: Record<string, { summary?: string; useIntro?: boolean; request: string; cta: string }> = {
  "/mattress-cleaning": {
    useIntro: true,
    request: "צלמו את המזרן ואת הכתם מקרוב. כתבו מה גודל המזרן והאם תרצו לנקות צד אחד או שניים.",
    cta: "שלחו תמונת מזרן להערכת מחיר",
  },
  "/car-upholstery-cleaning": {
    summary: "אנחנו שואבים את מושבי הבד ברכב ומטפלים בלכלוך ובכתמים לפי סוג הריפוד. הניקוי מתבצע אצלכם, ליד נקודת מים ושקע חשמל.",
    request: "שלחו תמונה של המושבים, ציינו את דגם הרכב ואת היישוב ונבדוק מחיר וזמינות.",
    cta: "שלחו תמונת מושבים להערכת מחיר",
  },
  "/sofa-cleaning": {
    useIntro: true,
    request: "תמונה של הספה כולה עוזרת לנו להעריך את גודלה. אם תרצו, אפשר לצרף תקריב של הבד.",
    cta: "שלחו תמונה להערכת מחיר",
  },
  "/mini-central-air-conditioner-cleaning": {
    summary: `אנחנו מנקים את המסננים ופתחי האוויר של המזגן המיני־מרכזי, ואת החלקים ביחידה הפנימית שאפשר להגיע אליהם דרך פתח השירות בתקרה. המחיר ${miniCentralStartingPrice} כולל מע״מ. ניקוי תעלות מתומחר בנפרד.`,
    request: "צלמו את פתח השירות בתקרה. לפי התמונה נבדוק אם יש גישה למערכת ומה אפשר לנקות.",
    cta: "שלחו תמונת פתח שירות לבדיקת התאמה",
  },
  "/post-renovation-cleaning": {
    summary: "לפני מעבר דירה אנחנו מנקים את הרצפות, הפנלים והמשטחים שסיכמנו איתכם. אחרי שיפוץ אנחנו מנקים גם אבק בנייה ובודקים אילו שאריות צבע או רובה אפשר להסיר בלי לפגוע במשטח.",
    request: "צרפו תמונות של החדרים והמשטחים שדורשים טיפול וציינו אם הדירה ריקה.",
    cta: "שלחו תמונות של הדירה להצעת מחיר",
  },
};

export function ServiceLandingView({
  config, contact, guide, tour, phoneNumber, phoneHref, whatsappHref, whatsappService, jsonLd, video, preview = false,
}: {
  config: ServiceLandingConfig;
  contact: ReactNode;
  guide?: ReactNode;
  tour?: ReactNode;
  phoneNumber: ReactNode;
  phoneHref?: string;
  whatsappHref?: string;
  whatsappService?: WhatsAppService;
  jsonLd?: ReactNode;
  video?: ReactNode;
  preview?: boolean;
}) {
  const copy = config.pageCopy;
  const more = !preview && !!guideFor[config.path];
  const miniCentral = config.path === "/mini-central-air-conditioner-cleaning";
  const propertyCleaning = config.path === "/post-renovation-cleaning";
  const sofaCleaning = config.path === "/sofa-cleaning";
  const dedicatedPropertyService = getPropertyCleaningService(config.path);
  // The hero is a single column below 768px. Above that it gets 46% of
  // the grid after padding and gap. Subtract its border from the 512px cap.
  const propertyImageSizes = "(max-width: 543px) calc(100vw - 40px), (max-width: 767px) 504px, " +
    "(max-width: 1023px) calc(46vw - 59px), (max-width: 1256px) calc(46vw - 74px), 504px";
  const quote = dedicatedPropertyService ? {
    useIntro: true,
    request: `כתבו לנו את היישוב ואת פרטי הנכס. כדאי לציין ${dedicatedPropertyService.quotePrompt}.`,
    cta: "בקשת הצעת מחיר בוואטסאפ",
  } : serviceQuoteCopy[config.path];
  const heroSummary = [serviceScopeCopy[config.path], quote?.useIntro ? config.intro : quote?.summary]
    .filter(Boolean).join(" ");
  const NavLink = preview ? DisabledLink : Link;
  const serviceImages = getServiceImages(config);
  const primaryImage = getPrimaryServiceImage(config);
  const resultImages = [
    {
      src: primaryImage,
      alt: config.mediaPresentation?.resultAlt || `צילום מהשטח במהלך ${config.serviceName}`,
    },
  ];

  return (
    <div className={miniCentral ? "mini-central-landing pb-20 sm:pb-0" : "pb-20 sm:pb-0"}>
      {jsonLd}
      {more ? <>
        <ServiceCover path={config.path} title={config.h1} wa={whatsappHref} phone={phoneHref}/>
        {config.path==="/mattress-cleaning"?<MattressQuote/>:propertyCleaning?<PropertyCleaningDetails/>:<QuoteBrief path={config.path} whatsappHref={whatsappHref}/>}
        <div className="section-container cb-more">
          <nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold theme-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/">בית</Link></li><li aria-hidden="true">/</li>
              <li><Link href="/services">שירותים</Link></li><li aria-hidden="true">/</li>
              <li aria-current="page">{config.serviceName}</li>
            </ol>
          </nav>
          <p>{heroSummary}</p>
          {quote&&!quote.useIntro&&<p>{quote.request}</p>}
        </div>
      </>:(dedicatedPropertyService||sofaCleaning)&&!preview ? <>
        <LeadHero kind={sofaCleaning?"sofa":"property"} title={config.h1} wa={whatsappHref} phone={phoneHref} service={whatsappService}
         artwork={sofaCleaning ? <picture>
           <source media="(min-width: 1000px)" srcSet="/motion/sofa-extraction-wide.webp" />
           <img className="cb-sofa-photo" src="/motion/sofa-extraction.webp" width={760} height={570} alt="" fetchPriority="high" />
         </picture> : undefined}
         price={dedicatedPropertyService?getPropertyPriceBand(propertyCleaningPrices[0],dedicatedPropertyService.id)[0]:sofaStartingPrice}
         jump={sofaCleaning&&config.beforeAfter&&config.resultsHidden!==true?"#service-results":sofaCleaning?"#contact-form":"#property-pricing"}
         label={sofaCleaning&&config.beforeAfter&&config.resultsHidden!==true?"לתוצאות לפני ואחרי":sofaCleaning?"לבקשת הצעה":"למחשבון מחיר הדירה"}
         note={sofaCleaning?"שלחו תמונה של הספה להצעת מחיר":"אומדן ראשוני. הצעה סופית לאחר בדיקת הפרטים."}/>
        {sofaCleaning&&<QuoteBrief path={config.path} whatsappHref={whatsappHref}/>}
        {dedicatedPropertyService&&<PropertyCleaningPricing pageService={dedicatedPropertyService} review={isSiteReview()} />}
        <div className="section-container cb-more">
          <nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold theme-muted">
              <ol className="flex flex-wrap items-center gap-2">
                <li><NavLink href="/">בית</NavLink></li>
                <li aria-hidden="true">/</li>
                <li><NavLink href="/services">שירותים</NavLink></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{config.serviceName}</li>
              </ol>
            </nav>
          <p>{config.intro}</p>
          {dedicatedPropertyService&&<a className="font-bold underline" href="#property-brief">בדיקת מחיר וזמינות</a>}
          {dedicatedPropertyService?.id==="contractor_apartment"&&<NavLink className="font-bold underline" href="/before-occupancy-cleaning">דירה יד שנייה? לניקיון לפני כניסה</NavLink>}
        </div>
      </>:<ServiceHero
        eyebrow={config.eyebrow}
        summary={dedicatedPropertyService && !preview ? ({
          before_occupancy:"ניקיון דירה לפני מעבר כולל שטיפת רצפות וניקוי של משטחי המטבח וחדרי הרחצה. בתיאום מראש ננקה גם ארונות ריקים מבפנים, חלונות נגישים ומסילות.",
          after_renovation:"אנחנו מנקים אבק בנייה מהרצפות, מהפנלים וממסילות החלונות. אם נשארו שאריות צבע ורובה, שלחו לנו תמונה מקרוב ונבדוק מה אפשר להסיר בבטחה.",
          contractor_apartment:"קיבלתם מפתח מהקבלן? בניקיון אחרי בנייה אנחנו מסירים אבק מהרצפות וממשטחי המטבח לפני הכנסת הרהיטים. אם נשארו שאריות צבע, דבק או רובה, נבדוק מה אפשר להסיר בבטחה לפי סוג המשטח."
        })[dedicatedPropertyService.id] : heroSummary}
        title={miniCentral ? "ניקוי מזגן מיני מרכזי" : config.h1}
        breadcrumbs={<nav aria-label="פירורי לחם" className="mb-5 text-sm font-bold text-white/75">
              <ol className="flex flex-wrap items-center gap-2">
                <li><NavLink href="/">בית</NavLink></li>
                <li aria-hidden="true">/</li>
                <li><NavLink href="/services">שירותים</NavLink></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{config.serviceName}</li>
              </ol>
            </nav>}
        badge={quote && !quote.useIntro ? <p>{quote.request}</p> : undefined}
        actions={dedicatedPropertyService && !preview ? <>
          <a className="service-callback-link" href="#property-pricing">{formatPropertyStartingPrice(dedicatedPropertyService.id)} · חישוב מחיר לדירה</a>
          <a className="btn-primary justify-center text-center" href="#property-brief">בדיקת מחיר וזמינות</a>
          <a className="service-call-link justify-center" href={phoneHref}><Icon name="phone" className="h-5 w-5"/>שיחה עם הצוות</a>
          {dedicatedPropertyService.id === "contractor_apartment" && (
            <NavLink className="service-callback-link" href="/before-occupancy-cleaning">
              דירה יד שנייה? לניקיון לפני כניסה
            </NavLink>
          )}
          <Suspense fallback={null}><ServiceProof kind="property" compact /></Suspense>
        </> : <>
          <a data-whatsapp-location="hero" data-whatsapp-service={whatsappService} href={whatsappHref} aria-disabled={preview || undefined} className="btn-whatsapp inline-flex">
            <Icon name="whatsapp" className="h-5 w-5" />{quote?.cta || copy?.whatsappCta || "שלחו לנו WhatsApp"}
          </a>
          <a href={phoneHref} aria-disabled={preview || undefined} className="service-call-link">
            <Icon name="phone" className="h-5 w-5" />{phoneNumber}
          </a>
          {sofaCleaning && config.beforeAfter && config.resultsHidden !== true && <a href="#service-results" className="service-callback-link">
            ראו ספה לפני ואחרי הניקוי
          </a>}
          {quote && <a href="#contact-form" className="service-callback-link">
            השאירו שם וטלפון ונחזור אליכם
          </a>}
        </>}
        media={!miniCentral ? <div className={`${dedicatedPropertyService ? "" : "reveal stagger-2 "}relative mx-auto aspect-[4/5] w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/15 bg-navy shadow-2xl`}>
            <ServiceImageCarousel
              images={serviceImages}
              alt={config.imageAlt}
              imageAlts={config.mediaPresentation?.heroAlts}
              className="absolute inset-0 h-full w-full"
              imageClassName="object-cover"
              imagePosition={config.imagePosition}
              imagePositions={config.imagePositions}
              sizes={dedicatedPropertyService ? propertyImageSizes : "(min-width: 1024px) 42vw, 100vw"}
              priority
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent" />
            {serviceImages.length > 0 && copy?.imageCaption && <p className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-navy/80 px-4 py-2 text-xs font-black text-white backdrop-blur">
              {copy.imageCaption}
            </p>}
          </div> : undefined}
      />}
      {preview && dedicatedPropertyService && <PropertyCleaningPricing pageService={dedicatedPropertyService} review={isSiteReview()} />}
      {dedicatedPropertyService && !preview && guide}
      {!preview && (dedicatedPropertyService || sofaCleaning) && <Suspense fallback={null}>
        <ServiceProof kind={sofaCleaning?"sofa":"property"} />
      </Suspense>}
      {sofaCleaning && !preview && <CleaningFilm service="sofa" />}
      {dedicatedPropertyService && !preview && <ApartmentReveal service={dedicatedPropertyService.id} />}
      {dedicatedPropertyService && !preview && tour}
      {propertyCleaning && !dedicatedPropertyService && !preview && <CleaningFilm service="walkthrough" />}
      {dedicatedPropertyService && !preview && (
        <ApartmentComparison />
      )}
      {(more||dedicatedPropertyService||sofaCleaning)&&!preview&&<div className="cb-album"><div className={`${dedicatedPropertyService ? "" : "reveal stagger-2 "}relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/15 bg-navy shadow-2xl`}>
            <ServiceImageCarousel
              images={serviceImages}
              alt={config.imageAlt}
              imageAlts={config.mediaPresentation?.heroAlts}
              className="absolute inset-0 h-full w-full"
              imageClassName="object-cover"
              imagePosition={config.imagePosition}
              imagePositions={config.imagePositions}
              sizes={dedicatedPropertyService ? propertyImageSizes : "(min-width: 1024px) 42vw, 100vw"}

            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent" />
            {serviceImages.length > 0 && copy?.imageCaption && <p className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-navy/80 px-4 py-2 text-xs font-black text-white backdrop-blur">
              {copy.imageCaption}
            </p>}
          </div></div>}
      <ServiceIntroduction text={quote?.useIntro ? quote.request : config.intro} links={<>
        <a href="#contact-form">{copy?.heroCta || "לקבלת הצעת מחיר"}</a>
        {dedicatedPropertyService && <a href="#property-pricing">למחשבון המחיר</a>}
        {!miniCentral && <div className="mt-7 flex flex-wrap gap-5 text-sm font-bold text-white/75">
              <NavLink href="/services" className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">כל השירותים</NavLink>
              <NavLink href="/gallery" className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">גלריית עבודות</NavLink>
              <NavLink href={`/contact?service=${encodeURIComponent(config.serviceName)}`} className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">יצירת קשר</NavLink>
              {config.relatedLinks.map((link) => (
                <NavLink key={link.href} href={link.href} className="hover:text-turquoise focus:ring-2 focus:ring-turquoise">
                  {link.label}
                </NavLink>
              ))}
            </div>}
      </>}>
        {miniCentral && <>
          <p>{config.benefitsDescription}</p>
          <p><a href="#duct-cleaning" className="font-bold underline underline-offset-4">מה כוללת בדיקת תעלות המיזוג?</a></p>
        </>}
        {sofaCleaning && !preview && <p>רוצים לבדוק מה משפיע על המחיר לפני ששולחים תמונה? ראו את <Link href="/sofa-cleaning-price" prefetch={false} className="font-bold underline underline-offset-4">מדריך המחיר לניקוי ספות</Link>.</p>}
      </ServiceIntroduction>

      {propertyCleaning && !more && <PropertyCleaningDetails preview={preview} />}
      {sofaCleaning && <section id="office-upholstery" className="section-block scroll-mt-24 theme-section-clean">
        <div className="section-container">
          <h2 className="text-2xl font-black sm:text-3xl">ניקוי ספות וריפודים לעסקים</h2>
          <p className="mt-4 max-w-2xl leading-7 theme-muted">
            מנקים ספות המתנה, כורסאות וכיסאות מרופדים במשרדים ובעסקים. כדי שנוכל להעריך את היקף העבודה, ציינו את מספר הפריטים ואת היישוב וצרפו תמונות של הריפודים בוואטסאפ.
          </p>
          <a href="#contact-form" className="btn-primary mt-5 inline-flex">בקשת הצעה לניקוי במשרד</a>
        </div>
      </section>}
      {!miniCentral && !more && <section aria-label="יתרונות השירות" className="theme-section-clean py-5 sm:py-8">
        <div className="section-container grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {trustItems.map((item) => (
            <div key={item} className="flex items-center gap-3 rounded-2xl border theme-card p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-turquoise/15 text-turquoise-dark">
                <Icon name="check" className="h-5 w-5" />
              </span>
              <span className="text-sm font-black">{item}</span>
            </div>
          ))}
        </div>
      </section>}
      <section className="section-block theme-section-soft">
        <div className="section-container">
          <SectionHeading eyebrow={copy?.signsEyebrow || "סימנים שכדאי לבדוק"} title={config.signsTitle} description={config.signsDescription} tone="light" />
          <div className={`mt-7 grid gap-3 sm:mt-10 sm:grid-cols-2 ${miniCentral ? "grid-cols-2 lg:grid-cols-4" : "lg:grid-cols-5"}`}>
            {config.signs.map((item, index) => (
              <article key={item} className="card-lift reveal rounded-3xl border theme-card p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-turquoise/15 text-lg font-black text-turquoise-dark">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-black leading-7">{item}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>
      {miniCentral && (
        <section id="duct-cleaning" aria-labelledby="duct-cleaning-title" className="section-block scroll-mt-24 theme-section-clean">
          <div className="section-container">
            <div className="grid gap-6 rounded-3xl border theme-card p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-center">
              <div className="max-w-2xl">
                <h2 id="duct-cleaning-title" className="text-2xl font-black leading-tight sm:text-3xl">
                  מתי צריך לנקות תעלות מיזוג?
                </h2>
                <p className="mt-3 leading-7 theme-muted">
                  כדאי לבדוק את התעלות אם רואים הצטברות משמעותית של אבק או לכלוך בתוכן, או אם חלקיקי אבק יוצאים מהפתחים כשהמזגן עובד. אבק על התריס עצמו לא בהכרח מצביע על לכלוך בתוך התעלה.
                </p>
                <p className="mt-3 leading-7 theme-muted">
                  במהלך הביקור נבדוק את החלקים הנגישים ונראה אם יש צורך בניקוי ואם ניתן לבצע אותו. אם נמליץ על ניקוי, נאשר איתכם את מספר התעלות ואת המחיר הכולל לפני שמתחילים.
                </p>
                <p className="mt-3 leading-7 theme-muted">
                  בבקשה להצעת מחיר, ציינו בכמה חדרים יש פתחי מיזוג ובאילו מהם שמתם לב ללכלוך. צרפו צילום של פתח אחד ושל פתח הגישה ליחידה, אם הוא גלוי. כך נוכל להבין מראש מה נדרש לבדוק בביקור.
                </p>
              </div>
              <div className="rounded-2xl border border-turquoise/25 bg-turquoise/[0.08] p-4 sm:p-5">
                <p className="text-sm font-bold">תוספת לניקוי המערכת לפי הצורך</p>
                <p className="mt-1 font-bold">
                  <bdi className="text-3xl font-black text-turquoise-dark sm:text-4xl">{acDuctCleaningPrice} ₪</bdi>{" "}פעם אחת לעד שש תעלות בכל הביקור, עם ניקוי מערכת
                </p>
              </div>
            </div>
          </div>
        </section>
      )}
      {miniCentral && config.resultsHidden !== true && serviceImages.length > 0 && config.mediaPresentation && <section data-service-results className="section-block theme-section-clean">
        <div className="section-container grid items-center gap-7 lg:grid-cols-2">
          <SectionHeading eyebrow={copy?.resultEyebrow || "תיעוד מהשטח"} title={copy?.resultTitle || config.serviceName} description={config.resultDescription} tone="light" align="start" />
          <ServiceImageCarousel images={serviceImages} alt={config.imageAlt} imageAlts={config.mediaPresentation.heroAlts}
            className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2rem] border theme-card"
            imageClassName="object-cover" imagePosition={config.imagePosition} imagePositions={config.imagePositions}
            sizes="(min-width: 1024px) 40vw, 100vw" />
        </div>
      </section>}
      <section className="section-block premium-service-section theme-section-contrast">
        <div className="section-container">
          <SectionHeading eyebrow={copy?.processEyebrow || "תהליך מסודר"} title={config.processTitle} description={config.processDescription} />
          <ol className={`mt-7 grid gap-4 sm:mt-10 sm:grid-cols-2 ${miniCentral ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
            {config.process.map((step, index) => (
              <li key={step} className="card-lift rounded-3xl border theme-inverse-card p-5 sm:p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-turquoise font-black text-navy">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-lg font-black leading-7 text-white">{step}</h3>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {!miniCentral && <section className="section-block theme-section-clean">
        <div className="section-container grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <SectionHeading
              eyebrow="CleanBrothers"
              title={copy?.benefitsTitle || "למה לבחור ב-CleanBrothers?"}
              description={config.benefitsDescription}
              align="start"
              tone="light"
            />
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {config.benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3 rounded-2xl border theme-card p-4 font-black">
                  <Icon name="check" className="h-5 w-5 shrink-0 text-turquoise-dark" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <ServiceImageCarousel
            responsive={config.path === "/carpet-cleaning"}
            images={serviceImages}
            alt={`צילום של ${config.serviceName} על ידי CleanBrothers`}
            imageAlts={config.mediaPresentation?.benefitAlts}
            className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border theme-card bg-navy"
            imageClassName="object-cover"
            imagePosition={config.imagePosition}
            imagePositions={config.imagePositions}
            sizes="(min-width: 1024px) 45vw, 100vw"
          />
        </div>
      </section>}
      {config.video ? (
        <section className="section-block premium-service-section theme-section-contrast">
          <div className="section-container">
            <SectionHeading
              eyebrow="וידאו מהשטח"
              title={config.video.title}
              description={config.video.description}
            />
            {video}
          </div>
        </section>
      ) : null}
      {!miniCentral && config.resultsHidden !== true && <section id="service-results" data-service-results className="section-block theme-section-soft">
        <div className="section-container">
          <SectionHeading
            eyebrow={copy?.resultEyebrow || "עבודות ניקוי"}
            title={copy?.resultTitle || (config.beforeAfter ? "לפני ואחרי מאותה עבודת ניקוי" : "דוגמאות לעבודות ניקוי")}
            description={config.resultDescription}
            tone="light"
          />
          {config.beforeAfter ? (
            <div className="mx-auto mt-7 max-w-4xl sm:mt-10">
              <BeforeAfterCard {...config.beforeAfter} variant="gallery" />
            </div>
          ) : (
            <div className="mx-auto mt-7 grid max-w-5xl items-center gap-7 sm:mt-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {resultImages.map((image) => (
                  <div
                    key={image.src}
                    className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border theme-card bg-navy"
                  >
                    {image.src ? <Image
                      src={image.src}
                      unoptimized={image.src.startsWith("/admin/media/file/") || image.src.startsWith("/cms-media/")}
                      alt={image.alt}
                      fill
                      className="object-cover object-center"
                      sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 40vw, (min-width: 640px) 45vw, 100vw"
                    /> : <ServiceImageCarousel images={[]} alt={config.serviceName} className="absolute inset-0 h-full w-full" />}
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-3xl font-black leading-tight sm:text-4xl">
                  {copy?.resultHeading || "עבודות ניקוי של CleanBrothers"}
                </h3>
                <p className="mt-4 text-base leading-8 theme-muted sm:text-lg">
                  {copy?.resultNote || (primaryImage ? "לצפייה בעבודות נוספות, היכנסו לגלריית העבודות שלנו." : "לצפייה בתיעוד עבודות נוספות, היכנסו לגלריית העבודות שלנו.")}
                </p>
                <NavLink href="/gallery" className="btn-secondary mt-6 inline-flex">
                  <Icon name="gallery" className="ml-2 h-5 w-5" />
                  {copy?.galleryCta || "לצפייה בגלריית לפני ואחרי"}
                </NavLink>
              </div>
            </div>
          )}
        </div>
      </section>}
      <section className="section-block theme-section-clean">
        <div className="section-container max-w-4xl">
          <SectionHeading eyebrow="שאלות נפוצות" title={copy?.faqTitle || `מה חשוב לדעת על ${config.serviceName}?`} tone="light" />
          <div className="mt-7 grid gap-3 sm:mt-10">
            {config.faqs.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border theme-card p-5 open:border-turquoise/40">
                <summary className="cursor-pointer list-none font-black focus:ring-2 focus:ring-turquoise">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}
                    <span aria-hidden="true" className="text-2xl text-turquoise-dark transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 border-t border-[var(--card-border)] pt-3 leading-7 theme-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      {!preview && <ServiceResources path={config.path}/>}
      <ServiceAreas
        content={{ ...serviceAreasContent, title: `אזורי שירות עבור ${config.serviceName}` }}
        areas={miniCentral ? miniCentralServiceAreas : sofaCleaning ? sofaServiceAreas :
          propertyCleaning || dedicatedPropertyService ? propertyServiceAreas : undefined}
      />
      {sofaCleaning && !preview ? <GuideLinks topic="sofa" /> : null}
      {miniCentral && !preview ? <GuideLinks /> : null}
      {(propertyCleaning || dedicatedPropertyService) && !preview ? <GuideLinks topic="property" /> : null}
      <section id="contact-form" className="scroll-mt-24 section-block theme-section-soft pb-28 sm:pb-20">
        <div className="section-container grid items-start gap-7 lg:grid-cols-[0.78fr_1.22fr] lg:gap-10">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-black text-turquoise-dark">{copy?.contactEyebrow || `הצעת מחיר עבור ${config.serviceName}`}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{copy?.contactTitle || "השאירו פרטים ונחזור אליכם"}</h2>
            <p className="mt-4 text-base leading-8 theme-muted">
              {preview ? "תצוגה מקדימה בלבד — הטופס ופעולות יצירת הקשר מושבתים." : propertyCleaning ? "בחרו בטופס את סוג הניקיון המתאים לנכס. השאירו פרטים ונחזור לבירור מצב הנכס, ההיקף והמועד המבוקש." : copy?.contactDescription || "השירות כבר מסומן בטופס. הפרטים נשלחים דרך טופס האתר הקיים ישירות לצוות CleanBrothers."}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a data-whatsapp-location="contact" data-whatsapp-service={whatsappService} href={whatsappHref} aria-disabled={preview || undefined} className="btn-primary inline-flex">{copy?.contactWhatsappCta || "שלחו תמונה ב-WhatsApp"}</a>
              <a href={phoneHref} aria-disabled={preview || undefined} className="btn-secondary inline-flex">
                התקשרו: {phoneNumber}
              </a>
            </div>
          </div>
          {contact}
        </div>
      </section>
      <div
        aria-label={`פעולות מהירות עבור ${config.serviceName}`}
        className="mobile-service-actions fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-navy/96 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_rgba(8,19,31,0.22)] backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <a data-whatsapp-location="sticky" data-whatsapp-service={whatsappService} href={whatsappHref} aria-disabled={preview || undefined} className={`flex min-h-11 items-center justify-center rounded-xl bg-[#22c55e] px-2 text-center text-xs font-black ${miniCentral ? "text-navy" : "text-white"} focus:ring-2 focus:ring-white`}>
            WhatsApp
          </a>
          <a href={phoneHref} aria-disabled={preview || undefined} className="flex min-h-11 items-center justify-center rounded-xl border border-white/25 px-2 text-center text-xs font-black text-white focus:ring-2 focus:ring-turquoise">
            {miniCentral ? "בדיקת זמינות" : "התקשרו עכשיו"}
          </a>
          <a href="#contact-form" className="flex min-h-11 items-center justify-center rounded-xl bg-turquoise px-2 text-center text-xs font-black text-navy focus:ring-2 focus:ring-white">
            {copy?.heroCta || "קבלת הצעת מחיר"}
          </a>
        </div>
      </div>
    </div>
  );
}
