export function bookingPreviewEnabled() {
  return (
    process.env.BOOKING_PREVIEW_ENABLED === "1" &&
    (process.env.VERCEL_ENV === "preview" ||
      (!process.env.VERCEL && process.env.NODE_ENV === "development"))
  );
}
