import "../globals.css";
import type { ReactNode } from "react";
export default function BookingLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
