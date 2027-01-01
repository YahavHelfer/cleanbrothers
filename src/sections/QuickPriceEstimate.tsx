"use client";

import {MiniService} from "@/components/MiniService";
import { sofaStartingPrice, mattressPrices } from "@/content/upholstery-prices";
import { miniCentralStartingPrice, wallAcMultipleQuote } from "@/content/local-ac-prices";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { quickEstimateContent } from "./quick-estimate-content";

type DirtLevel = "קל" | "בינוני" | "קשה";
type ServiceKey = "sofa" | "mattress" | "carpet" | "car" | "ac";

type PriceOption = {
  label: string;
  ranges: Record<DirtLevel, string>;
};

type ServiceConfig = {
  label: string;
  icon: "sofa" | "mattress" | "carpet" | "car" | "ac";
  options: PriceOption[];
};

const dirtLevels: DirtLevel[] = ["קל", "בינוני", "קשה"];
const serviceOrder: ServiceKey[] = ["ac", "sofa", "mattress", "carpet", "car"];

const pricingConfig: Record<ServiceKey, ServiceConfig> = {
  sofa: {
    label: "ספה",
    icon: "sofa",
    options: [
      {
        label: "2 מושבים",
        ranges: { קל: `החל מ־${sofaStartingPrice} ₪`, בינוני: `החל מ־${sofaStartingPrice} ₪`, קשה: `החל מ־${sofaStartingPrice} ₪` },
      },
      {
        label: "3 מושבים",
        ranges: { קל: `החל מ־${sofaStartingPrice} ₪`, בינוני: `החל מ־${sofaStartingPrice} ₪`, קשה: `החל מ־${sofaStartingPrice} ₪` },
      },
      {
        label: "ספה פינתית",
        ranges: { קל: `החל מ־${sofaStartingPrice} ₪`, בינוני: `החל מ־${sofaStartingPrice} ₪`, קשה: `החל מ־${sofaStartingPrice} ₪` },
      },
      {
        label: "פינתית גדולה",
        ranges: { קל: `החל מ־${sofaStartingPrice} ₪`, בינוני: `החל מ־${sofaStartingPrice} ₪`, קשה: `החל מ־${sofaStartingPrice} ₪` },
      },
    ],
  },
  mattress: { label: "מזרון", icon: "mattress", options: [
    { label: "יחיד — צד אחד", ranges: { קל: `${mattressPrices.single.one} ₪`, בינוני: `${mattressPrices.single.one} ₪`, קשה: `${mattressPrices.single.one} ₪` } },
    { label: "יחיד — שני צדדים", ranges: { קל: `${mattressPrices.single.both} ₪`, בינוני: `${mattressPrices.single.both} ₪`, קשה: `${mattressPrices.single.both} ₪` } },
    { label: "זוגי — צד אחד", ranges: { קל: `${mattressPrices.double.one} ₪`, בינוני: `${mattressPrices.double.one} ₪`, קשה: `${mattressPrices.double.one} ₪` } },
    { label: "זוגי — שני צדדים", ranges: { קל: `${mattressPrices.double.both} ₪`, בינוני: `${mattressPrices.double.both} ₪`, קשה: `${mattressPrices.double.both} ₪` } },
    { label: "מיטה וחצי — צד אחד", ranges: { קל: `${mattressPrices.smallDouble.one} ₪`, בינוני: `${mattressPrices.smallDouble.one} ₪`, קשה: `${mattressPrices.smallDouble.one} ₪` } },
    { label: "מיטה וחצי — שני צדדים", ranges: { קל: `${mattressPrices.smallDouble.both} ₪`, בינוני: `${mattressPrices.smallDouble.both} ₪`, קשה: `${mattressPrices.smallDouble.both} ₪` } },
    { label: "מיטת נוער — היקף לפי תמונה", ranges: { קל: `${mattressPrices.youth} ₪`, בינוני: `${mattressPrices.youth} ₪`, קשה: `${mattressPrices.youth} ₪` } },
  ] },
  carpet: {
    label: "שטיח",
    icon: "carpet",
    options: [
      {
        label: "קטן",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
      {
        label: "בינוני",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
      {
        label: "גדול",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
    ],
  },
  car: {
    label: "רכב",
    icon: "car",
    options: [
      {
        label: "מושבים קדמיים",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
      {
        label: "רכב פרטי",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
      {
        label: "רכב משפחתי",
        ranges: { קל: "הצעה לפי תמונה", בינוני: "הצעה לפי תמונה", קשה: "הצעה לפי תמונה" },
      },
    ],
  },
  ac: {
    label: "מזגן", icon: "ac", options: [
      { label: "מזגנים עיליים", ranges: { קל: wallAcMultipleQuote, בינוני: wallAcMultipleQuote, קשה: wallAcMultipleQuote } },
      { label: "מיני מרכזי", ranges: { קל: miniCentralStartingPrice, בינוני: miniCentralStartingPrice, קשה: miniCentralStartingPrice } },
    ],
  },
};

function ServiceIcon({ icon }: { icon: ServiceConfig["icon"] }) {
  const props = {
    className: "h-5 w-5",
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true,
  };

  if (icon === "mattress") {
    return (
      <svg {...props}>
        <path d="M4 10.5h16v6H4z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6.5 10.5V8.8A2.3 2.3 0 0 1 8.8 6.5h6.4a2.3 2.3 0 0 1 2.3 2.3v1.7M6 16.5V19M18 16.5V19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (icon === "carpet") {
    return (
      <svg {...props}>
        <path d="M6 5.5h12A2.5 2.5 0 0 1 20.5 8v8A2.5 2.5 0 0 1 18 18.5H6A2.5 2.5 0 0 1 3.5 16V8A2.5 2.5 0 0 1 6 5.5Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M7.5 9h9M7.5 12h9M7.5 15h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (icon === "car") {
    return (
      <svg {...props}>
        <path d="M6.5 15.8h11A2.5 2.5 0 0 0 20 13.3v-1.1a2.5 2.5 0 0 0-1.7-2.4l-1.1-.4-1.5-3.1A2.2 2.2 0 0 0 13.7 5H10a2.2 2.2 0 0 0-2 1.3L6.5 9.4l-.9.3A2.5 2.5 0 0 0 4 12v1.3a2.5 2.5 0 0 0 2.5 2.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M7.5 15.8V18M16.5 15.8V18M8 9.4h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (icon === "ac") {
    return (
      <svg {...props}>
        <path d="M5.5 6.5h13A2.5 2.5 0 0 1 21 9v3.2a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 12.2V9a2.5 2.5 0 0 1 2.5-2.5Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6.5 10.2h11M7.5 17c1.2.9 2.4.9 3.6 0M12.2 18.7c1.2.9 2.4.9 3.6 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <path d="M6.2 13.4v-2.2A3.2 3.2 0 0 1 9.4 8h5.2a3.2 3.2 0 0 1 3.2 3.2v2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M6.8 13h10.4a2.3 2.3 0 0 1 2.3 2.3V18H4.5v-2.7A2.3 2.3 0 0 1 6.8 13Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function Chip({
  children,
  isActive,
  onClick,
  ariaLabel,
}: {
  children: ReactNode;
  isActive: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={isActive}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-[0.82rem] font-black transition duration-300 focus:outline-none focus:ring-2 focus:ring-turquoise sm:px-4 sm:py-2 sm:text-sm ${
        isActive
          ? "border-turquoise bg-turquoise text-navy shadow-[0_0_0_4px_rgba(39,211,195,0.12),0_14px_30px_rgba(39,211,195,0.2)]"
          : "border-[var(--card-border)] bg-[var(--card)] text-[var(--foreground)] hover:border-turquoise/45 hover:bg-turquoise/10 hover:text-turquoise-dark"
      }`}
    >
      {children}
    </button>
  );
}

export function QuickPriceEstimate({ content = quickEstimateContent, preview = false }: {
  content?: typeof quickEstimateContent; preview?: boolean;
} = {}) {
  const [serviceKey, setServiceKey] = useState<ServiceKey>("ac");
  const [optionIndex, setOptionIndex] = useState(0);
  const [dirtLevel, setDirtLevel] = useState<DirtLevel>("בינוני");

  const currentService = pricingConfig[serviceKey];
  const currentOption =
    currentService.options[Math.min(optionIndex, currentService.options.length - 1)];
  const isMini=serviceKey==="ac" && currentOption.label==="מיני מרכזי";
  const priceRange = currentOption.ranges[dirtLevel];

  const whatsAppMessage = useMemo(
    () =>
      [
        "היי CleanBrothers, אשמח לקבל מחיר מדויק לפי תמונה.",
        `שירות: ${currentService.label}`,
        `סוג פריט: ${currentOption.label}`,
        `רמת לכלוך: ${dirtLevel}`,
        `מחיר מוצג באתר: ${priceRange}`,
        "אני מצרף/ת תמונה בהודעה הבאה.",
      ].join("\n"),
    [currentOption.label, currentService.label, dirtLevel, priceRange],
  );

  function handleServiceChange(nextService: ServiceKey) {
    setServiceKey(nextService);
    setOptionIndex(0);
  }

  return (
    <section className="reveal theme-section-clean relative overflow-hidden py-8 sm:py-16 lg:py-18">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-turquoise/35 to-transparent" />

      <div className="section-container">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-black text-turquoise-dark sm:text-sm">
            {content.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-black leading-tight text-[var(--foreground)] sm:text-5xl">
            {content.title}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 theme-muted sm:hidden">
            {isMini?"בחרו מספר מערכות ותוספת תעלות לפי הצורך.":content.mobileDescription}
          </p>
          <p className="mx-auto mt-3 hidden max-w-2xl text-sm leading-7 theme-muted sm:mt-5 sm:block sm:text-lg sm:leading-8">
            {content.description.replace("מחירי המזגנים הם מחירי פתיחה הכפופים לבדיקה ולהיקף העבודה.", "למיני מרכזי מחיר סופי למערכת.")}
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-semibold leading-7">
            {wallAcMultipleQuote} ניקוי מיני מרכזי {miniCentralStartingPrice}, כולל מע״מ. ניקוי פנימי של תעלות בתוספת אחת לביקור.
          </p>
        </div>

        <div className="mx-auto mt-5 grid max-w-6xl gap-3 pb-16 sm:mt-9 sm:gap-4 sm:pb-0 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch lg:gap-6">
          <div className="reveal stagger-1 rounded-[1.35rem] border theme-glass p-3.5 sm:rounded-[2rem] sm:p-6">
            <div className="space-y-4 sm:space-y-5">
              <div>
                <h3 className="mb-2 text-sm font-black text-[var(--foreground)] sm:mb-3 sm:text-base">
                  1. בחרו שירות
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {serviceOrder.map((key) => {
                    const service = pricingConfig[key];

                    return (
                      <button
                        key={key}
                        type="button"
                        aria-label={`בחירת שירות ${service.label}`}
                        aria-pressed={serviceKey === key}
                        onClick={() => handleServiceChange(key)}
                        className={`card-lift flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-[1rem] border px-2.5 py-2 text-sm font-black transition duration-300 focus:outline-none focus:ring-2 focus:ring-turquoise sm:min-h-28 sm:gap-2 sm:rounded-[1.5rem] sm:px-3 sm:py-3 ${
                          serviceKey === key
                            ? "border-turquoise bg-turquoise/14 text-turquoise-dark shadow-[0_0_0_4px_rgba(39,211,195,0.1),0_18px_38px_rgba(39,211,195,0.16)]"
                            : "border-[var(--card-border)] bg-[var(--card)] text-[var(--foreground)] hover:border-turquoise/40 hover:bg-turquoise/8"
                        }`}
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-turquoise/12 text-turquoise-dark ring-1 ring-turquoise/22 sm:h-10 sm:w-10 sm:rounded-2xl">
                          <ServiceIcon icon={service.icon} />
                        </span>
                        {service.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-black text-[var(--foreground)] sm:mb-3 sm:text-base">
                  2. בחרו סוג פריט
                </h3>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {currentService.options.map((option, index) => (
                    <Chip
                      key={option.label}
                      isActive={optionIndex === index}
                      onClick={() => setOptionIndex(index)}
                      ariaLabel={`בחירת ${option.label}`}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </div>
              </div>

              {!isMini&&<div>
                <h3 className="mb-2 text-sm font-black text-[var(--foreground)] sm:mb-3 sm:text-base">
                  3. רמת לכלוך
                </h3>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {dirtLevels.map((level) => (
                    <Chip
                      key={level}
                      isActive={dirtLevel === level}
                      onClick={() => setDirtLevel(level)}
                      ariaLabel={`בחירת רמת לכלוך ${level}`}
                    >
                      {level}
                    </Chip>
                  ))}
                </div>
              </div>}
            </div>
          </div>

          {isMini?<MiniService inlineHome compact review={preview}/>:<aside className="card-lift reveal stagger-2 flex flex-col justify-between rounded-[1.35rem] border theme-card p-4 pb-8 sm:rounded-[2rem] sm:p-8">
            <div>
              <p className="text-sm font-black text-turquoise-dark">
                מחיר השירות
              </p>
              <div
                key={`${serviceKey}-${optionIndex}-${dirtLevel}`}
                className="reveal mt-2.5 rounded-[1.2rem] border border-turquoise/22 bg-turquoise/10 p-4 text-center sm:mt-3 sm:rounded-[1.35rem] sm:p-6"
                aria-live="polite"
              >
                <p className="text-sm font-black theme-muted">
                  {currentService.label} · {currentOption.label} · {dirtLevel}
                </p>
                <p className={serviceKey === "ac" && optionIndex === 0
                  ? "mt-2 text-base font-black leading-7 text-[var(--foreground)] sm:text-lg"
                  : "mt-2 text-4xl font-black leading-none text-[var(--foreground)] sm:text-5xl"}>
                  {priceRange}
                </p>
              </div>

              <p className="mt-3 rounded-2xl border border-[var(--card-border)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-sm font-bold leading-6 theme-muted sm:mt-4 sm:px-4 sm:py-3">
                המחירים כוללים מע״מ. מחירי הספות הם מחירי פתיחה. קסטה ומיני מרכזי הם שירותים נפרדים.
              </p>
            </div>

            <div className="mt-4 sm:mt-5">
              {preview ? <span aria-disabled="true" className="btn-primary inline-flex w-full min-h-10 px-4 py-2 text-xs sm:min-h-12 sm:px-7 sm:py-3.5 sm:text-base">שלחו תמונה לקבלת מחיר מדויק</span> : <a
                data-whatsapp-location="quote"
                href={getWhatsAppLink(whatsAppMessage)}
                target="_blank"
                rel="noreferrer"
                aria-label="שלחו תמונה לקבלת מחיר מדויק"
                className="btn-primary inline-flex w-full min-h-10 px-4 py-2 text-xs sm:min-h-12 sm:px-7 sm:py-3.5 sm:text-base"
              >
                שלחו תמונה לקבלת מחיר מדויק
              </a>}
              <p className="mt-2 text-center text-xs font-bold theme-muted sm:mt-3">
                ללא התחייבות - הערכה מהירה לפי תמונה.
              </p>
            </div>
          </aside>}
        </div>
      </div>
    </section>
  );
}
