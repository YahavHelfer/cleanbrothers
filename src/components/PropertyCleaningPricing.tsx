import { PropertyCleaningCalculator } from "@/components/PropertyCleaningCalculator";
import { formatPropertyStartingPrice, maxOpeningArea } from "@/content/property-cleaning-pricing";
import type { getPropertyCleaningService } from "@/content/property-cleaning-services";

export function PropertyCleaningPricing({ pageService, review }: { pageService: NonNullable<ReturnType<typeof getPropertyCleaningService>>; review: boolean }) {
  return (
    <section id="property-pricing" aria-labelledby="property-pricing-title" className="section-block scroll-mt-24 theme-section-soft">
      <div className="section-container">
        <h2 id="property-pricing-title" className="text-3xl font-black sm:text-4xl">כמה יעלה לנקות את הדירה?</h2>
        <p className="mt-3 max-w-3xl leading-7 theme-muted">
          {pageService.id === "contractor_apartment" ? "ניקיון לדירה בודדת מקבלן" : pageService.label}{" "}
          <strong>{formatPropertyStartingPrice(pageService.id)}</strong>.
          {" "}מחיר הפתיחה מתאים לדירה עד {maxOpeningArea} מ״ר עם לכלוך קל. המחיר הסופי נקבע לפי פרטי הדירה, התמונות והעבודה הנדרשת.
        </p>
        {pageService.id === "contractor_apartment" && <p className="mt-2 max-w-3xl leading-7 theme-muted">
          החישוב מבוסס על מחירון ייעודי לדירה בודדת מקבלן. למספר דירות אפשר לקבל הצעה לפי הפרויקט.
        </p>}
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <PropertyCleaningCalculator pageService={pageService} review={review} />
          <div className="min-w-0 rounded-2xl border theme-card p-5 sm:p-6">
            <h3 className="text-lg font-black">מה משפיע על המחיר?</h3>
            <p className="mt-2 text-sm leading-7 theme-muted">
              שטח ומספר חדרים, כמות האבק ושאריות הצבע או הרובה, נגישות לנכס והיקף העבודה שסוכם. חלונות, מסילות, תריסים נגישים ופנים ארונות ריקים לפי ההיקף המוסכם. מרפסות, מקרר, תנור, פוליש ועבודות חריגות בתמחור נפרד. אם אין מעלית או שהגישה מוגבלת, ציינו את הקומה בטופס כדי שנוכל לדייק בהצעה.
            </p>
            <p className="mt-3 text-sm font-bold leading-7">לחדר אחד, ל־7 חדרים ומעלה, לבית פרטי או לפנטהאוז נכין הצעת מחיר אישית.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
