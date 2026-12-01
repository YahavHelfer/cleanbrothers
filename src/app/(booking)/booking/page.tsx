import { notFound } from "next/navigation";
import { bookingPreviewEnabled } from "@/lib/booking-preview";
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
  return <BookingForm sofa={(await searchParams).service === "sofa"} />;
}
