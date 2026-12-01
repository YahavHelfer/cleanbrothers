import { notFound } from "next/navigation";
import { bookingPreviewEnabled, productionBookingEnabled } from "@/lib/booking-preview";
import BookingForm from "./BookingForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "הזמנת ניקוי אונליין",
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
