import {LeadHero} from "@/components/LeadHero";
import {MiniService} from "@/components/MiniService";
import { CleaningFilm } from "@/components/CleaningFilm";
import { wallAcMultipleQuote } from "@/content/local-ac-prices";
import { NearbyServices, MoreReading } from "@/components/LocalServiceLinks";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcPricingCards } from "@/components/AcPricingCards";
import { PublishedAcCityLinks } from "@/components/PublishedAcCityLinks";
import { ContactForm } from "@/components/ContactForm";
import { JsonLd } from "@/components/JsonLd";
import { businessConfig } from "@/config/business";
import { getLocalAcCity, isPublishedLocalAcCity, localAcBasePath, localAcCityLinks, publishedLocalAcLinks } from "@/content/local-ac-pilot";
import { bookingPreviewEnabled } from "@/lib/booking-preview";
import { serviceRegistry } from "@/content/service-registry";
import { buildMetadata } from "@/lib/seo";
import { isLocalAcPreview } from "@/lib/local-ac-preview";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { isSiteReview } from "@/lib/site-review";
import { GoogleCallTrackingNumber } from "@/components/GoogleCallTrackingNumber";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";
import { getWhatsAppMessage } from "@/lib/whatsapp-messages";
import { PreviewContactActions } from "./PreviewContactActions";

type LocalPageProps = { params: Promise<{ city: string }> };

// Keep the full-site review separate from the AC-only branch's global redirects.
function isCityReview() {
  return process.env.VERCEL_ENV === "preview" &&
    (process.env.VERCEL_GIT_COMMIT_REF === "review/lead-booking-20261228" ||
      process.env.AC_NORTH_REVIEW === "1");
}

export const dynamicParams = false;
export function generateStaticParams() {
  const isolated = isLocalAcPreview();
  if (isSiteReview() && !isolated && !isCityReview()) return [];
  return (isolated ? localAcCityLinks : publishedLocalAcLinks)
    .map(({ path }) => ({ city: path.slice(localAcBasePath.length + 1) }));
}

const servicePhoto = {
  url: "/images/services/Air-conditioner-cleaning4.JPG",
  alt: "צילום מעבודת ניקוי מזגן עילי",
};

async function getPilotPage({ params }: LocalPageProps) {
  const isolated = isLocalAcPreview();
  const preview = isolated || isCityReview();
  const { city: slug } = await params;
  if ((!preview && isSiteReview()) || (!isolated && !isPublishedLocalAcCity(slug))) notFound();
  const city = getLocalAcCity(slug);
  if (!city) notFound();

  return { city, preview, path: `${localAcBasePath}/${slug}`, heading: `ניקוי מזגנים ב${city.name}` };
}

export async function generateMetadata(props: LocalPageProps): Promise<Metadata> {
  const { city, preview, path, heading } = await getPilotPage(props);

  return {
    ...buildMetadata({
      title: `${heading} | מחיר ושירות עד הבית | CleanBrothers`,
      description: city.description,
      path,
      image: servicePhoto,
    }),
    keywords: null,
    ...(preview ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function LocalAcPage(props: LocalPageProps) {
  const { city, preview, path, heading } = await getPilotPage(props);
  const whatsappHref = buildDirectWhatsAppLink(getWhatsAppMessage("air-conditioner-cleaning"));
  const multipleUnitsHref = buildDirectWhatsAppLink(`היי, אשמח לתאם ניקוי מרוכז של כמה מזגנים ב${city.name}.`);
  const serviceName = serviceRegistry["air-conditioner-cleaning"].crmName;
  const serviceSchema = buildPageServiceJsonLd({ serviceName: heading, intro: city.description, path });

  return (
    <>
    <LeadHero kind="wall" booking={bookingPreviewEnabled()} city={city.name} wa={whatsappHref} disabled={preview} service="air-conditioner-cleaning"
      jump="#ac-pricing" label="למחירי החבילות"><h1>{heading}</h1></LeadHero>
    <article className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <JsonLd id="local-ac-service" data={{
        ...serviceSchema,
        areaServed: { "@type": ["עמק חפר", "לב השרון"].includes(city.name) ? "AdministrativeArea" : "City", name: city.name },
      }} />
      <JsonLd id="local-ac-breadcrumbs" data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: businessConfig.siteUrl },
          { "@type": "ListItem", position: 2, name: "ניקוי מזגנים", item: businessConfig.siteUrl + localAcBasePath },
          { "@type": "ListItem", position: 3, name: city.name, item: businessConfig.siteUrl + path },
        ],
      }} />

      <section id="ac-pricing" aria-labelledby="ac-pricing-title" className="mt-10 scroll-mt-24 rounded-2xl px-2 py-6 theme-section-soft sm:px-6">
        <AcPricingCards preview={preview} whatsappHref={whatsappHref} multipleUnitsHref={multipleUnitsHref} />
      </section>
      <nav aria-label="מיקום באתר" className="mb-7 text-sm">
        {preview ? <span>דפי עיר לבדיקה</span> : <Link href="/">בית</Link>}
        <span aria-hidden="true"> / </span>
        {preview ? <span>ניקוי מזגנים</span> : <Link href={localAcBasePath}>ניקוי מזגנים</Link>}
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{city.name}</span>
      </nav>

      <section className="grid items-center gap-6 sm:grid-cols-2 sm:gap-10">
        <div>
          <h2 className="text-2xl font-black">מה כולל הניקוי ב{city.name}?</h2>
          <p className="mt-4 leading-7">ניקוי בבית הלקוח של הפילטרים, הסוללה והחלקים הנגישים ביחידה הפנימית, לפי מבנה המזגן והגישה אליו.</p>
          <a className="mt-3 inline-block font-black underline underline-offset-4" href="#ac-pricing">{wallAcMultipleQuote}</a>
          {preview ? <PreviewContactActions /> : <div className="mt-5 flex flex-wrap gap-2">
            <a className="btn-primary" data-whatsapp-service="air-conditioner-cleaning" data-whatsapp-location="quote"
              href={whatsappHref}>תיאום ב־WhatsApp</a>
            <a className="btn-secondary" href={`tel:${businessConfig.phoneDisplay.replace(/[^0-9+]/g, "")}`}>
              <span className="sr-only">התקשרו אלינו </span><GoogleCallTrackingNumber />
            </a>
            {bookingPreviewEnabled() ? <Link href="/booking?service=ac" prefetch={false} className="btn-secondary">הזמנה אונליין</Link> : <a href="#contact" className="btn-secondary">השאירו פרטים</a>}
          </div>}
        </div>
        <figure>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src={servicePhoto.url} alt={servicePhoto.alt} fill
              sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1152px) 50vw, 540px"
              loading="lazy" className="object-cover object-[center_35%]" />
          </div>
          <figcaption className="mt-2 text-sm">צילום להמחשת השירות</figcaption>
        </figure>
      </section>

      {!preview && <CleaningFilm service="ac" contactHref="#contact" />}
      <section className="mt-10 max-w-3xl space-y-3">
        <h2 className="text-2xl font-black">{city.localTitle}</h2>
        <p className="leading-7">{city.localCopy}</p>
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer font-bold">{city.question}</summary>
          <p className="mt-2 leading-7">{city.answer}</p>
        </details>
      </section>



      {city.name === "קיסריה" && <nav aria-label="מיזוג במשרד" className="mt-4 flex flex-wrap gap-5 font-bold underline underline-offset-4">
        <Link href="/cassette-air-conditioner-cleaning">ניקוי מזגן קסטה</Link>
        <Link href="/business-ac-cleaning">ניקוי מזגנים במשרדים</Link>
      </nav>}
      <section aria-labelledby="local-ac-prices" className="mt-8 max-w-3xl space-y-4">
        <h2 id="local-ac-prices" className="text-2xl font-black">מה ההבדל בין סוגי הניקוי?</h2>
        <ul className="list-disc space-y-2 ps-5 leading-7">
          <li><strong>ניקוי בסיסי</strong> מתאים ללכלוך שגרתי ומתמקד בפילטרים ובחלקים נגישים ביחידה.</li>
          <li><strong>ניקוי עמוק</strong> מתאים להצטברות משמעותית בתוך היחידה. ההיקף נקבע לפי מצבה והגישה לרכיבים פנימיים.</li>
          <li><strong>טיפול בבעיה ספציפית</strong> מותאם לממצאים, למשל ריח, סימני עובש, סתימה או טפטוף. בדיקה מקדימה קובעת את העבודה הנדרשת ואת המחיר.</li>
        </ul>
        <p className="leading-7">לתיאום כמה מזגנים בביקור אחד, צלמו כל יחידה וציינו אם הגישה אליה מוגבלת. ההצעה נקבעת לפי סוג העבודה והבדיקה.</p>
      </section>

      {!preview && <><NearbyServices slug={path.split("/").pop()!} current={path}/><MoreReading topic="mini"/></>}
      <MiniService compact cityName={city.name} review={preview}/>
      <div id="contact" className="mt-10 max-w-3xl scroll-mt-24">
        {preview && <p className="mb-3 text-sm font-semibold" id="contact-review-notice">טופס בדיקה בלבד. הזינו נתוני דמה. הפרטים לא יועברו לצוות.</p>}
        <ContactForm initialCity={city.name} initialService={serviceName} review={preview} />
      </div>

      <section className="mt-9" aria-labelledby="local-ac-nearby-title">
        <h2 id="local-ac-nearby-title" className="text-xl font-black">ניקוי מזגנים ביישובים נוספים</h2>
        <PublishedAcCityLinks currentPath={path} preview={isLocalAcPreview()} />
      </section>
    </article></>
  );
}
