import { Icon } from "@/components/Icon";
import { acBaseline } from "@/cms/content/special-baseline";
import type { AirConditionerCleaningContent } from "@/cms/content/special-model";
import { wallAcPackagePrices, publicWallAcCounts, wallAcMultipleQuote } from "@/content/local-ac-prices";

type AcPricingCardsProps = {
  title?: string;
  promotion?: AirConditionerCleaningContent["promotion"];
  preview?: boolean;
  whatsappHref?: string;
  multipleUnitsHref?: string;
};

export function AcPricingCards({
  title = acBaseline.copy.pricingTitle,
  preview = false,
  whatsappHref,
  multipleUnitsHref,
}: AcPricingCardsProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <h2 id="ac-pricing-title" className="text-2xl font-black">{title}</h2>
      <p className="mt-3 text-lg font-black">{wallAcMultipleQuote}</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {publicWallAcCounts.map(n => <div className="theme-card rounded-xl border p-3 text-center" key={n}>
          {n} מזגנים <b className="block text-xl">{wallAcPackagePrices[n].toLocaleString("he-IL")} ₪</b>
        </div>)}
      </div>
      <a data-whatsapp-location="quote" href={preview ? undefined : multipleUnitsHref ?? whatsappHref}
        aria-disabled={preview || undefined} className="btn-whatsapp mt-4 inline-flex">
        <Icon name="whatsapp" className="h-5 w-5" /> תיאום בוואטסאפ
      </a>
    </div>
  );
}
