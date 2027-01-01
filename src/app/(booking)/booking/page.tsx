import { buildMetadata } from "@/lib/seo";
import { businessConfig } from "@/config/business";
import { notFound } from "next/navigation";
import { bookingPreviewEnabled, productionBookingEnabled } from "@/lib/booking-preview";
import BookingForm from "./BookingForm";

export const dynamic = "force-dynamic";
export const metadata = {
  metadataBase: new URL(businessConfig.siteUrl),
  ...buildMetadata({ title: "הזמנת ניקוי מזגנים אונליין | Clean Brothers", path: "/booking",
    description: "בחרו מספר מזגנים, בדקו מחיר וחלון הגעה ושלחו את הבקשה לאישור סופי של הצוות." }),
  robots: { index: false, follow: false },
};
export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string | string[]; ac?: string | string[] }>;
}) {
  if (!bookingPreviewEnabled()) notFound();
  const { service, ac } = await searchParams;
  const initialAc = typeof ac === "string" && /^[2-8]$/.test(ac) ? Number(ac) : 2;
  const acOnly = productionBookingEnabled();
  return <BookingForm key={initialAc} acOnly={acOnly}
    initialAc={initialAc} sofa={!acOnly && service === "sofa"} />;
}
