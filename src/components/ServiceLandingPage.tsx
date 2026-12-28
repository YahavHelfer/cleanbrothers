import { TeamCleaningTour } from "./TeamCleaningTour";
import { PropertyGuide } from "./PropertyGuide";
import { isAcPriceAlignmentPreview } from "@/lib/local-ac-preview";
import type { Metadata } from "next";
import { getPropertyCleaningService } from "@/content/property-cleaning-services";
import { ContactForm } from "@/components/ContactForm";
import { GoogleCallTrackingNumber } from "@/components/GoogleCallTrackingNumber";
import { JsonLd } from "@/components/JsonLd";
import { YouTubeLiteEmbed } from "@/components/YouTubeLiteEmbed";
import { ServiceLandingView } from "@/components/ServiceLandingView";
import { businessConfig } from "@/config/business";
import type { ServiceLandingConfig } from "@/content/service-landing";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { buildMetadata } from "@/lib/seo";
import { getPrimaryServiceImage } from "@/lib/service-images";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { isSiteReview } from "@/lib/site-review";

export function buildServiceLandingMetadata(
  config: ServiceLandingConfig,
): Metadata {
  const primaryImage = getPrimaryServiceImage(config);
  return buildMetadata({
    title: config.metaTitle,
    description: config.metaDescription,
    path: config.path,
    image: primaryImage ? { url: primaryImage, alt: config.imageAlt } : undefined,
  });
}

export function ServiceLandingPage({ config, crmServiceName = config.serviceName }: {
  config: ServiceLandingConfig; crmServiceName?: string;
}) {
  const miniCentral = config.path === "/mini-central-air-conditioner-cleaning";
  const propertyCleaning = config.path === "/post-renovation-cleaning";
  const dedicatedPropertyService = getPropertyCleaningService(config.path);
  const phoneHref = "tel:0559577731";
  const preview = isAcPriceAlignmentPreview();
  const whatsappHref = preview ? undefined : getWhatsAppLink(miniCentral ? "היי, אשמח לתאם ניקוי מזגן מיני מרכזי. היישוב שלי: ___. מצרף/ת תמונות של המזגן ופתח הגישה." : propertyCleaning ? "היי, אשמח לקבל הצעת מחיר לניקיון אחרי שיפוץ ולפני אכלוס" : `היי, אשמח לקבל הצעת מחיר עבור ${config.serviceName}.`, config.path);
  return ServiceLandingView({
    preview,
    config,
    guide: dedicatedPropertyService && !preview ? <PropertyGuide key={dedicatedPropertyService.key} service={dedicatedPropertyService.key} review={isSiteReview()} /> : null,
    contact: <ContactForm initialService={dedicatedPropertyService?.id ?? crmServiceName}
      propertyEstimateEnabled={Boolean(dedicatedPropertyService)} review={Boolean(dedicatedPropertyService) && isSiteReview()} />,
    phoneNumber: <GoogleCallTrackingNumber>055-957-7731</GoogleCallTrackingNumber>,
    phoneHref: preview ? undefined : phoneHref,
    whatsappService: dedicatedPropertyService?.key,
    whatsappHref,
    tour: dedicatedPropertyService && !preview ? <TeamCleaningTour service={dedicatedPropertyService.key} whatsappHref={whatsappHref} whatsappService={dedicatedPropertyService.key} /> : null,
    jsonLd: <>
      <JsonLd id={`${config.path.slice(1)}-service-jsonld`} data={buildPageServiceJsonLd(config)} />
      <JsonLd id={`${config.path.slice(1)}-breadcrumb-jsonld`} data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "בית", item: businessConfig.siteUrl },
          { "@type": "ListItem", position: 2, name: "שירותים", item: `${businessConfig.siteUrl}/services` },
          { "@type": "ListItem", position: 3, name: config.serviceName, item: `${businessConfig.siteUrl}${config.path}` },
        ],
      }} />
    </>,
    video: config.video ? <YouTubeLiteEmbed videoId={config.video.youtubeId} title={config.video.title}
      poster={config.video.poster} watchUrl={config.video.watchUrl} /> : null,
  });
}
