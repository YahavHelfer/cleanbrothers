import { homeHeading } from "@/cms/home/brand-copy";
import {LeadHero} from "@/components/LeadHero";
import { HeroFilm } from "./HeroFilm";
import Image from "next/image";
import Link from "next/link";
import { getWhatsAppLink } from "@/lib/whatsapp";

const trustChips = [
  "לבית, לעסק ולרכב",
  "שירות עד הבית",
  "הערכת מחיר לפי תמונה",
];


const reservistCertificate = "/images/reservist-owned-certificate.webp";

export const heroContent = {
  eyebrow: "CleanBrothers • שירותי ניקיון מקצועיים",
  title: homeHeading,
  description: "ניקוי ספות, מזרנים, שטיחים, ריפודי רכב, מזגנים וחלונות — עם שירות מקצועי עד אליכם.",
  primaryLabel: "שלחו תמונה וקבלו הערכת מחיר",
  secondaryLabel: "צפו בכל השירותים",
  trustChips,
  backgroundAlt: "ניקוי ספה מקצועי בבית הלקוח",
};

export function Hero({ content = heroContent, preview = false }: {
  content?: typeof heroContent; preview?: boolean;
} = {}) {
  if(!preview) return <>
    <LeadHero title={content.title} kind="home" wa={getWhatsAppLink()} label={content.secondaryLabel} jump="/services"
     artwork={<img className="cb-home-art" src="/motion/clean-brothers-home-wide.webp"
       width={1672} height={941} alt="" fetchPriority="high" />}
     note="ניקוי מזגנים, ספות ודירות. שלחו תמונה ונתאים לכם הצעה." />
    <div className="section-container cb-home">
      <a href={reservistCertificate} target="_blank" rel="noopener">
        <Image src={reservistCertificate} alt="" width={595} height={842} sizes="40px" />
        עסק בבעלות מילואימניקים
      </a>
      <p>{content.description}</p>
      <Link href="/services">{content.secondaryLabel}</Link>
    </div>
  </>;
  return (
    <section className="premium-hero relative overflow-hidden">
      <HeroFilm />
      <div className="section-container premium-hero-grid">
        <div className="hero-copy">
          <p className="hero-eyebrow">{content.eyebrow}</p>
          <h1>{content.title}</h1>
          <p className="hero-description">{content.description}</p>
          <div className="hero-actions">
            {preview ? <span className="btn-whatsapp inline-flex" aria-disabled="true">{content.primaryLabel}</span> :
              <a data-whatsapp-location="hero" href={getWhatsAppLink()} className="btn-whatsapp inline-flex">{content.primaryLabel}<span aria-hidden="true">↗</span></a>}
            {preview ? <span className="btn-secondary inline-flex" aria-disabled="true">{content.secondaryLabel}</span> :
              <Link href="/services" className="btn-secondary inline-flex">{content.secondaryLabel}</Link>}
          </div>
          <a href={reservistCertificate} target="_blank" rel="noopener"
            aria-label="עסק בבעלות מילואימניקים, לצפייה בתעודה בחלון חדש"
            className="mt-4 inline-flex max-w-full items-center gap-3 rounded-2xl border border-[var(--turquoise-dark)] bg-[var(--surface-soft)] p-2 pe-4 text-[var(--foreground)]">
            <Image src={reservistCertificate} alt="" width={595} height={842} sizes="48px"
              className="h-auto w-12 shrink-0 rounded-md" />
            <span className="flex flex-col gap-0.5">
              <strong className="text-sm font-extrabold sm:text-base">עסק בבעלות מילואימניקים</strong>
              <span className="text-sm text-[var(--turquoise-dark)] underline underline-offset-4">לצפייה בתעודה</span>
            </span>
          </a>
          <ul className="hero-trust">{content.trustChips.map(item => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
