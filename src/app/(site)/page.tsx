import { alignAcPriceCopy } from "@/content/ac-price-revision";
import { isAcPriceAlignmentPreview } from "@/lib/local-ac-preview";
import { JsonLd } from "@/components/JsonLd";
import { buildServiceJsonLd } from "@/lib/structured-data";
import { getPublicSiteChrome } from "@/cms/site/public-source";
import { HomeBlocksView } from "@/cms/home/HomeBlocksView";
import { getPublicHome } from "@/cms/home/public-source";
import { PublicScheduledPromotion } from "@/cms/schedules/PublicScheduledPromotion";
import { getPublicActivePromotion } from "@/cms/schedules/public-source";
import { buildMetadata } from "@/lib/seo";
import { getGoogleReviews } from "@/cms/reviews/source";

export async function generateMetadata() {
  const { page } = await getPublicHome();
  return buildMetadata({
    title: alignAcPriceCopy(page.seoTitle, "home"),
    description: alignAcPriceCopy(page.seoDescription, "home"),
    path: "/",
  });
}

export default async function Home() {
  const [{ settings }, source, homePromotion] = await Promise.all([getPublicSiteChrome(), getPublicHome(),
    isAcPriceAlignmentPreview() ? null : getPublicActivePromotion("home", "home")]);
  const reviews = source.page.blocks.some(block => block.type === "homeGoogleReviews" && !block.hidden) ?
    await getGoogleReviews("public") : null;
  return (
    <>
      <JsonLd id="cleanbrothers-service-jsonld" data={buildServiceJsonLd(settings)} />
      {homePromotion && <PublicScheduledPromotion active={homePromotion} />}
      <HomeBlocksView page={source.page} revisionId={source.revisionId || "static-home-baseline"}
        preview={isAcPriceAlignmentPreview()} media={source.media} promotions={source.promotions} reviews={reviews} serviceAreas={settings.serviceAreas} />
    </>
  );
}
