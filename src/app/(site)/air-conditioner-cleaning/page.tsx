import Link from "next/link";
import { bookingPreviewEnabled } from "@/lib/booking-preview";
import { AcPriceTable } from "@/components/AcPriceTable";
import { PublishedAcCityLinks } from "@/components/PublishedAcCityLinks";
import { isAcPriceAlignmentPreview } from "@/lib/local-ac-preview";
import type { Metadata } from "next";
import { AirConditionerCleaningLandingPage } from "@/components/AirConditionerCleaningLandingPage";
import { getPublicSpecialService } from "@/cms/content/public-source";
import { specialMedia } from "@/cms/content/special-view";
import { buildMetadata } from "@/lib/seo";
import { PublicScheduledPromotion } from "@/cms/schedules/PublicScheduledPromotion";
import { getPublicActivePromotion } from "@/cms/schedules/public-source";

export async function generateMetadata(): Promise<Metadata> {
 const { content, media } = await getPublicSpecialService("air-conditioner-cleaning");
 if (content.schemaVersion !== 4) throw new Error("Invalid AC content");
 const title = content.seoTitle, description = content.seoDescription;
 const seoImage = specialMedia(content, "seo", media)[0];
 return {
  ...buildMetadata({ title, description, path: "/air-conditioner-cleaning",
    image: seoImage ? { url: seoImage.src, alt: seoImage.alt } : undefined }),
  keywords: content.keywords,
 };

}
export default async function AirConditionerCleaningPage() {
  const { content, media, images } = await getPublicSpecialService("air-conditioner-cleaning");
  if (content.schemaVersion !== 4) throw new Error("Invalid AC content");
  const active = isAcPriceAlignmentPreview() ? null : await getPublicActivePromotion("service", "air-conditioner-cleaning");
  const contentPage = <>
   <AirConditionerCleaningLandingPage content={content} media={media} serviceImages={images} />
   <section className="section-container max-w-3xl space-y-4 py-8" aria-labelledby="ac-service-pricing">
     <h2 id="ac-service-pricing" className="text-2xl font-black">מחירון ניקוי מזגנים</h2>
     <AcPriceTable />
   </section>
   <PublishedAcCityLinks />
 </>;
  const page = bookingPreviewEnabled() ? <><div className="section-container py-3"><p className="mb-2 font-bold">ניקוי מזגן עילי בהזמנה אונליין: 300 ₪ למזגן אחד, ומ־2 מזגנים 200 ₪ ליחידה באותו ביקור.</p><Link className="inline-block rounded-xl bg-sky-800 px-5 py-3 font-bold text-white" href="/booking?service=ac">הזמנת ניקוי אונליין</Link></div>{contentPage}</> : contentPage;
  return active ? <><PublicScheduledPromotion active={active} />{page}</> : page;
}
