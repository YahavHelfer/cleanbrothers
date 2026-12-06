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
  searchParams: Promise<{ service?: string }>;
}) {
  if (!bookingPreviewEnabled()) notFound();
  return <BookingForm acOnly={productionBookingEnabled()} sofa={!productionBookingEnabled() && (await searchParams).service === "sofa"} />;
}
