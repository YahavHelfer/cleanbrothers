import { publicServiceAreas } from "@/config/service-areas";
import { PublishedAcCityLinks } from "@/components/PublishedAcCityLinks";
import { ServiceAreaGroups } from "@/components/ServiceAreaGroups";
import { SectionHeading } from "@/components/SectionHeading";

export const serviceAreasContent = {
  eyebrow: "אזורי שירות",
  title: "שירותי ניקיון עד הלקוח באזור המרכז",
  mobileDescription: "הזמינות משתנה לפי השירות והיישוב.",
  description: "הזמינות משתנה לפי השירות והיישוב. שלחו תמונה ואת היישוב בוואטסאפ לבדיקת זמינות ולקבלת הערכת מחיר.",
};

export function ServiceAreas({ content = serviceAreasContent, areas = publicServiceAreas, linkAcCities = false }: {
  content?: typeof serviceAreasContent;
  areas?: readonly string[];
  linkAcCities?: boolean;
} = {}) {
  const description = content.description.startsWith("CleanBrothers מגיעים לבית או לעסק בפתח תקווה,")
    ? serviceAreasContent.description : content.description;
  const mobileDescription = content.mobileDescription.startsWith("מגיעים לערי המרכז")
    ? serviceAreasContent.mobileDescription : content.mobileDescription;
  return (
    <section className="reveal theme-section-clean py-8 sm:py-16 lg:py-18">
      <div className="section-container">
        <div className="rounded-[1.5rem] border theme-card p-4 sm:rounded-[2rem] sm:p-8">
          <SectionHeading
            align="start"
            eyebrow={content.eyebrow}
            title={content.title}
            mobileDescription={mobileDescription}
            description={description}
            tone="light"
          />

          {linkAcCities ? <PublishedAcCityLinks areas={areas} /> : <ServiceAreaGroups areas={areas} />}
        </div>
      </div>
    </section>
  );
}
