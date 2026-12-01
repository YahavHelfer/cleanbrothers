import Link from "next/link";
import { bookingPreviewEnabled, productionBookingEnabled } from "@/lib/booking-preview";
import { ServiceLandingPage, buildServiceLandingMetadata } from "@/components/ServiceLandingPage";
import { getPublicService } from "@/cms/content/public-source";
import { toServiceLandingProps } from "@/content/service-landing-adapter";
import { PublicScheduledPromotion } from "@/cms/schedules/PublicScheduledPromotion";
import { getPublicActivePromotion } from "@/cms/schedules/public-source";

export async function generateMetadata() {
  const { page } = await getPublicService("sofa-cleaning");
  return buildServiceLandingMetadata(toServiceLandingProps(page).config);
}
export default async function ServicePage() {
  const [source, active] = await Promise.all([getPublicService("sofa-cleaning"), getPublicActivePromotion("service", "sofa-cleaning")]);
  const contentPage = <ServiceLandingPage {...toServiceLandingProps(source.page)} />;
  const page = bookingPreviewEnabled() && !productionBookingEnabled() ? <><div className="section-container py-3"><Link className="inline-block rounded-xl bg-sky-800 px-5 py-3 font-bold text-white" href="/booking?service=sofa">הזמנת ניקוי אונליין</Link></div>{contentPage}</> : contentPage;
  return active ? <><PublicScheduledPromotion active={active} />{page}</> : page;
}
