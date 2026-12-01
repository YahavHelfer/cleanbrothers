export const localBookingDatabase =
  process.env.BOOKING_FULL_LAB === "1" && isLocalBookingLab()
    ? "http://127.0.0.1:57421"
    : "http://127.0.0.1:57321";

export function isLocalBookingLab() {
  return (
    process.env.BOOKING_LOCAL_LAB === "1" &&
    process.env.BOOKING_PREVIEW_ENABLED === "1" &&
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV
  );
}

export function productionBookingEnabled() {
  return process.env.VERCEL_ENV === "production" &&
    process.env.BOOKING_PILOT_ENABLED === "1" &&
    process.env.BOOKING_PILOT_SUPABASE_REF === "qokukjfnlmjtggbddhkm" &&
    Boolean(process.env.BOOKING_PILOT_SERVICE_KEY);
}

export function bookingPreviewEnabled() {
  if (productionBookingEnabled()) return true;
  return (
    process.env.BOOKING_PREVIEW_ENABLED === "1" &&
    (isLocalBookingLab() ||
      process.env.VERCEL_ENV === "preview" ||
      (!process.env.VERCEL && process.env.NODE_ENV === "development"))
  );
}
