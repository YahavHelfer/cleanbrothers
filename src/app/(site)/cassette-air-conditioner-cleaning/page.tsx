import { CommercialAcPage } from "@/components/CommercialAcPage";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "ניקוי מזגן קסטה בתקרה | Clean Brothers",
  description: "איך מזהים מזגן קסטה, אילו חלקים ניתן לנקות ומה משפיע על המחיר? שלחו תמונות של היחידה והגישה לקבלת הצעה מותאמת לבית או למשרד.",
  path: "/cassette-air-conditioner-cleaning",
});

export default function CassetteCleaningPage() {
  return <CommercialAcPage kind="cassette" />;
}
