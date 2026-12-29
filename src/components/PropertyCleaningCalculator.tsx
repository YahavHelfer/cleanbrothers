"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatPropertyPrice, getPropertyEstimateRange, getPropertyEstimateWhatsAppMessage, parsePropertyEstimate,
  personalQuote, propertyCleaningPrices, propertyConditions, propertyEstimateApplyEvent, type PropertyEstimate,
} from "@/content/property-cleaning-pricing";
import { propertyCleaningServices } from "@/content/property-cleaning-services";
import { buildDirectWhatsAppLink } from "@/lib/whatsapp";

export function PropertyCleaningCalculator({ pageService, review }: { pageService: PropertyEstimate["service"]; review: boolean }) {
  const [service, setService] = useState<string>(pageService.id);
  const [rooms, setRooms] = useState("");
  const [area, setArea] = useState("");
  const [condition, setCondition] = useState("standard");
  const [showMessage, setShowMessage] = useState(false);
  const selection = [service, rooms, area, condition].join(":");
  const estimate = parsePropertyEstimate(selection);
  const range = estimate && getPropertyEstimateRange(estimate);
  const message = estimate && getPropertyEstimateWhatsAppMessage(estimate);

  // One stable calculator result per visit to this component, never a conversion.
  const calculator = useRef<HTMLElement>(null);
  const validSelection = estimate ? selection : "";
  useEffect(() => {
    if (review || !validSelection) return;
    const timer = window.setTimeout(() => {
      calculator.current?.dispatchEvent(new Event("property-calculator-use", { bubbles: true }));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [review, validSelection]);

  function fillContactForm(event: React.MouseEvent<HTMLAnchorElement>) {
    const section = document.getElementById("contact-form");
    const form = section?.querySelector("form");
    if (!estimate || !section || !form) return;

    event.preventDefault();
    form.dispatchEvent(
      new CustomEvent(propertyEstimateApplyEvent, { detail: selection }),
    );
    if (window.location.hash !== "#contact-form") window.history.pushState(null, "", "#contact-form");
    section.scrollIntoView({ block: "start" });
    form.querySelector<HTMLInputElement>("#fullName")?.focus({ preventScroll: true });
  }

  return (
    <section ref={calculator} className="min-w-0 rounded-2xl border theme-card p-4 sm:p-6" aria-labelledby="property-calculator-title">
      <h3 id="property-calculator-title" className="scroll-mt-28 text-xl font-black sm:text-2xl">מחשבון הערכת מחיר</h3>
      <p className="mt-2 text-sm leading-6 theme-muted">בחרו את פרטי הנכס כדי לראות טווח משוער.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-bold">
          סוג הניקיון
          <select className="field min-h-12 min-w-0 text-base" value={service} onChange={event => setService(event.target.value)}>
            {propertyCleaningServices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold">
          מספר חדרים
          <select className="field min-h-12 min-w-0 text-base" value={rooms} onChange={event => setRooms(event.target.value)}>
            <option value="">בחרו מספר חדרים</option>
            {propertyCleaningPrices.map(row => <option key={row.rooms} value={row.rooms}>{row.rooms} חדרים</option>)}
            <option value="house">בית פרטי או פנטהאוז</option>
            <option value="other">חדר אחד או 7 חדרים ומעלה</option>
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold">
          שטח הנכס במ״ר
          <input className="field min-h-12 min-w-0 text-base" type="number" inputMode="numeric" min={1} max={9999}
            step={1} placeholder="לדוגמה 90" value={area} onChange={event => setArea(event.target.value)} />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-bold">
          מצב הנכס
          <select className="field min-h-12 min-w-0 text-base" value={condition} onChange={event => setCondition(event.target.value)}>
            {propertyConditions.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
      </div>
      <div role="status" aria-atomic="true" className="mt-5 rounded-xl border border-turquoise/30 bg-turquoise/10 p-4">
        <p className="text-sm font-bold">הערכת מחיר</p>
        {range ? <p className="mt-1 text-2xl font-black"><bdi dir="ltr">{formatPropertyPrice(range)}</bdi> ₪</p>
          : estimate ? <p className="mt-1 text-xl font-black">{personalQuote}</p>
          : <p className="mt-1 text-sm">בחרו מספר חדרים והזינו שטח במ״ר במספר שלם בין 1 ל־9,999.</p>}
        {estimate && <p className="mt-2 text-sm leading-6 theme-muted">
          {range ? "הטווח כולל מע״מ והוא הערכה בלבד. המחיר הסופי תלוי במצב הדירה, בנגישות ובהיקף שסוכם. מרפסת, מקרר, תנור, פוליש ועבודות חריגות בתמחור נפרד."
            : "נבדוק את שטח הנכס, התמונות והיקף העבודה ונכין הצעה מותאמת."}
        </p>}
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {review ? <button type="button" className="btn-whatsapp disabled:cursor-not-allowed disabled:opacity-60" disabled={!message}
          aria-expanded={showMessage && Boolean(message)} aria-controls="property-whatsapp-preview" onClick={() => setShowMessage(!showMessage)}>
          תצוגת הודעת וואטסאפ
        </button> : message && <a className="btn-whatsapp" href={buildDirectWhatsAppLink(message)}
          data-whatsapp-service={pageService.key} data-whatsapp-location="quote" data-property-estimate={selection}>
          הצעת מחיר בוואטסאפ
        </a>}
        {estimate && <a className="btn-primary" href="#contact-form" onClick={fillContactForm}>הצעת מחיר בטופס</a>}
      </div>
      {review && <p id="property-whatsapp-preview" hidden={!showMessage || !message} className="mt-3 whitespace-pre-line text-sm leading-7 theme-muted">{message}</p>}
    </section>
  );
}
