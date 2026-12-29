import { PropertyCleaningCalculator } from "@/components/PropertyCleaningCalculator";
import { formatPropertyPrice, formatPropertyStartingPrice, maxOpeningArea, personalQuote, propertyCleaningPrices } from "@/content/property-cleaning-pricing";
import type { getPropertyCleaningService } from "@/content/property-cleaning-services";

export function PropertyCleaningPricing({ pageService, review }: { pageService: NonNullable<ReturnType<typeof getPropertyCleaningService>>; review: boolean }) {
  return (
    <section id="property-pricing" aria-labelledby="property-pricing-title" className="section-block scroll-mt-24 theme-section-soft">
      <div className="section-container">
        <h2 id="property-pricing-title" className="text-3xl font-black sm:text-4xl">מחירון ניקיון דירות</h2>
        <p className="mt-3 max-w-3xl leading-7 theme-muted">
          {pageService.id === "contractor_apartment" ? "ניקיון לדירה בודדת מקבלן" : pageService.label}{" "}
          <strong>{formatPropertyStartingPrice(pageService.id)}</strong>.
          {" "}מחיר הפתיחה מתאים לדירה עד {maxOpeningArea} מ״ר עם לכלוך קל. כל הטווחים כוללים מע״מ. המחיר הסופי נקבע לפי פרטי הדירה, התמונות והעבודה הנדרשת.
        </p>
        {pageService.id === "contractor_apartment" && <p className="mt-2 max-w-3xl leading-7 theme-muted">
          החישוב מבוסס על מחירון ייעודי לדירה בודדת מקבלן. למספר דירות אפשר לקבל הצעה לפי הפרויקט.
        </p>}
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
          <div className="min-w-0 rounded-2xl border theme-card p-3 sm:p-6">
            <table className="w-full table-fixed text-center text-[11px] sm:text-sm">
              <caption className="sr-only">טווחי מחיר לניקיון דירות לפי מספר חדרים וסוג הניקיון</caption>
              <thead>
                <tr className="border-b border-[var(--card-border)]">
                  <th scope="col" className="px-1 py-3">חדרים</th>
                  <th scope="col" className="px-1 py-3">לפני אכלוס</th>
                  <th scope="col" className="px-1 py-3">מקבלן</th>
                  <th scope="col" className="px-1 py-3">אחרי שיפוץ</th>
                </tr>
              </thead>
              <tbody>
                {propertyCleaningPrices.map(row => (
                  <tr key={row.rooms} className="border-b border-[var(--card-border)]">
                    <th scope="row" className="px-1 py-3">{row.rooms}</th>
                    <td className="px-1 py-3 tabular-nums"><bdi dir="ltr">{formatPropertyPrice(row.before)}</bdi></td>
                    <td className="px-1 py-3 tabular-nums"><bdi dir="ltr">{formatPropertyPrice(row.contractor)}</bdi></td>
                    <td className="px-1 py-3 tabular-nums"><bdi dir="ltr">{formatPropertyPrice(row.after)}</bdi></td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="px-1 py-3">1, 7+ חדרים / בית פרטי</th>
                  <td className="px-1 py-3">{personalQuote}</td>
                  <td className="px-1 py-3">{personalQuote}</td>
                  <td className="px-1 py-3">{personalQuote}</td>
                </tr>
              </tbody>
            </table>
            <h3 className="mt-5 border-t border-[var(--card-border)] pt-4 text-lg font-black">מה משפיע על המחיר?</h3>
            <p className="mt-2 text-sm leading-7 theme-muted">
              שטח ומספר חדרים, כמות האבק ושאריות הצבע או הרובה, נגישות לנכס והיקף העבודה שסוכם. חלונות, מסילות, תריסים נגישים ופנים ארונות ריקים לפי ההיקף המוסכם. מרפסות, מקרר, תנור, פוליש ועבודות חריגות בתמחור נפרד. אם אין מעלית או שהגישה מוגבלת, ציינו את הקומה בטופס כדי שנוכל לדייק בהצעה.
            </p>
          </div>
          <PropertyCleaningCalculator pageService={pageService} review={review} />
        </div>
      </div>
    </section>
  );
}
