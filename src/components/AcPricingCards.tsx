import { Icon } from "@/components/Icon";
import { acBaseline } from "@/cms/content/special-baseline";
import type { AirConditionerCleaningContent } from "@/cms/content/special-model";
import { wallAcPackagePrices } from "@/content/local-ac-prices";

type AcPricingCardsProps = {
  title?: string;
  promotion?: AirConditionerCleaningContent["promotion"];
  preview?: boolean;
  whatsappHref?: string;
  multipleUnitsHref?: string;
};

export function AcPricingCards({
  title = acBaseline.copy.pricingTitle,
  promotion = acBaseline.promotion,
  preview = false,
  whatsappHref,
  multipleUnitsHref,
}: AcPricingCardsProps) {
  const pricingPackages = [
    { units: 1, label: "מזגן אחד", price: promotion.startingPrice },
    { units: 2, label: "2 מזגנים", price: wallAcPackagePrices[2] },
    { units: 4, label: "4 מזגנים", price: wallAcPackagePrices[4] },
  ];
  return (
    <div className="mx-auto max-w-4xl">
      <div className="text-center">
        <h2 id="ac-pricing-title" className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-2 text-sm leading-6 theme-muted sm:text-base">
          המחירים הם לניקוי מזגנים עיליים באותו ביקור.
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-x-2.5 gap-y-4 sm:grid-cols-3 sm:gap-4">
        {pricingPackages.map(({ units, label, price }) => {
          const featured = units === 2;
          return (
            <li key={units} className={`theme-card relative flex min-w-0 flex-col items-center rounded-3xl border px-2.5 pb-4 pt-6 text-center sm:p-6 ${featured ? "ring-1 ring-blue-500" : ""}`}>
              {featured && (
                <span className="absolute -top-3 rounded-full bg-blue-700 px-3 py-1 text-xs font-black text-white">
                  מחיר מוזל
                </span>
              )}
              <div aria-hidden="true" className="relative mb-4 h-10 w-16 sm:h-12 sm:w-[5.25rem]">
                <div className="relative h-6 rounded-lg border border-sky-200 bg-gradient-to-b from-white to-sky-100 shadow-[0_4px_10px_#3b82f633] sm:h-7">
                  <div className="absolute end-2 top-1.5 h-1 w-1 rounded-full bg-blue-400" />
                  <div className="absolute inset-x-1 bottom-1 h-1.5 rounded-full bg-gradient-to-r from-sky-400 to-blue-700" />
                </div>
                <div className="absolute inset-x-3 bottom-0 flex justify-around">
                  {[1, 2, 3].map((line) => (
                    <span key={line} className="h-3 w-1 rotate-12 rounded-full bg-gradient-to-b from-sky-400 to-transparent" />
                  ))}
                </div>
              </div>
              <h3 className="text-sm font-black sm:text-lg">{label}</h3>
              <p className="mt-1 text-3xl font-black tabular-nums sm:text-4xl">
                {price} <span className="text-lg">₪</span>
              </p>
              <p className="mt-1 text-xs font-bold theme-muted sm:text-sm">
                {units === 1 ? "מזגן עילי" : "מחיר כולל לחבילה"}
              </p>
              <a
                data-whatsapp-location="quote"
                href={preview ? undefined : units === 1 ? whatsappHref : multipleUnitsHref ?? whatsappHref}
                aria-disabled={preview || undefined}
                aria-label={`תיאום בוואטסאפ — ${label}`}
                className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full border px-1.5 py-2 text-center text-xs font-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm ${featured ? "border-green-700 bg-green-700 text-white hover:bg-green-800" : "border-sky-200 bg-sky-50 text-sky-950 hover:bg-sky-100"}`}
              >
                <Icon name="whatsapp" className="h-4 w-4 shrink-0" />
                תיאום בוואטסאפ
              </a>
            </li>
          );
        })}
      </ul>
      <details className="theme-card mt-5 rounded-2xl border p-4">
        <summary className="cursor-pointer text-sm font-black">מחירים ל־3 ול־5–8 מזגנים</summary>
        <dl className="mt-3 divide-y divide-[var(--card-border)] text-sm">
          {([3, 5, 6, 7, 8] as const).map(units => (
            <div key={units} className="flex items-center justify-between gap-3 py-2">
              <dt>{units} מזגנים</dt>
              <dd className="font-bold tabular-nums">{wallAcPackagePrices[units].toLocaleString("he-IL")} ₪</dd>
            </div>
          ))}
        </dl>
      </details>
      {promotion.enabled && promotion.bundleEnabled && (
        <p className="mt-4 text-center font-black">מנקים 5 מזגנים? המזגן ה־6 עלינו.</p>
      )}
      <p className="mt-4 text-center text-xs leading-5 theme-muted sm:text-sm">
        {promotion.priceTerms}{promotion.enabled && promotion.bundleEnabled ? ` ${promotion.bundleTerms}` : ""}
      </p>
    </div>
  );
}
