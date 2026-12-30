import { CommercialAcPage } from "@/components/CommercialAcPage";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "ניקוי מזגנים למשרדים ולעסקים | Clean Brothers",
  description: "ניקוי מזגנים לעסקים ומוסדות לפי חדרים ושעות הפעילות. תיאום חד־פעמי או תקופתי לעיליים, למיני מרכזי ולקסטות. בקשו הצעה לפי כמות וגישה.",
  path: "/business-ac-cleaning",
});

export default function BusinessAcCleaningPage() {
  return <CommercialAcPage kind="office" />;
}
