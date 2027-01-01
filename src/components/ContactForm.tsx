"use client";

import { MINI } from "@/lib/mini-price";
import { useMini } from "./MiniSelection";
import { miniName,miniMoney } from "@/lib/mini-message";
import { WallRequest, useWallOffer } from "./WallOffer";
import { FormEvent, useEffect, useRef, useState } from "react";
import { getPropertyEstimateSummary, parsePropertyEstimate, propertyEstimateApplyEvent } from "@/content/property-cleaning-pricing";
import { propertyCleaningServices } from "@/content/property-cleaning-services";
import { contactServiceOptions } from "@/data/site";
import { parseContactLeadOutcome } from "@/lib/contact-lead-contract";
import {
  getOrCreateContactSubmissionAttempt,
  hasReportedContactSubmission,
  markContactSubmissionReported,
  reportEligibleContactLeadEvents,
  type ContactSubmissionAttempt,
  type LeadConsent,
} from "@/lib/contact-lead-submission";
import { hasAnalyticsConsent, hasAdStorageConsent } from "@/lib/consent";
import { trackGoogleAnalyticsEvent } from "@/lib/google-analytics";
import { reportGoogleAdsLeadConversion } from "@/lib/google-ads";
import { captureFirstTouchMarketingAttribution, getStoredMarketingAttribution } from "@/lib/marketing-attribution";
import { trackMetaPixelEvent } from "@/lib/meta-pixel";

export function postWebsiteLead({submissionId, consent, ...fields}:{submissionId:string; consent: LeadConsent} & Record<string,unknown>){
  let marketingAttribution = {};
  try {
    if (consent.analytics && consent.marketing) {
      captureFirstTouchMarketingAttribution();
      marketingAttribution = getStoredMarketingAttribution();
    }
  } catch { /* Cookie access can throw in restricted browsers. Never block the lead. */ }
  return fetch("/api/contact-lead",{
    method: "POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({...fields,submissionId,marketingAttribution,
      analyticsConsentAtSubmit: consent.analytics === true})
  });
}

type FormState = {
  fullName: string;
  phone: string;
  service: string;
  city: string;
  message: string;
};

const initialState: FormState = {
  fullName: "",
  phone: "",
  service: "",
  city: "",
  message: "",
};

type ContactFormProps = {
  initialService?: string;
  initialCity?: string;
  wallAc?: boolean;
  businessAc?: boolean;
  cassetteAc?: boolean;
  propertyEstimateEnabled?: boolean;
  review?: boolean;
};

export function ContactForm({ initialCity = "", initialService = "", wallAc = false, businessAc = false, cassetteAc = false, propertyEstimateEnabled = false, review = false }: ContactFormProps) {
  const propertyCleaningHub = initialService === "ניקיון אחרי שיפוץ ולפני אכלוס";
  const propertyCleaning = propertyCleaningServices.find(service => service.id === initialService || service.label === initialService);
  const availableServices = propertyCleaningHub || propertyCleaning
    ? propertyCleaningServices.map(({ id, label }) => ({ value: id, label }))
    : contactServiceOptions;
  const defaultService = contactServiceOptions.find(
    (option) => option.value === initialService || option.label === initialService,
  )?.value ?? "";
  const mini=useMini();
  const [addon,setAddon]=useState("");
  const [values, setValues] = useState<FormState>(() => ({
    ...initialState,
    city: mini?.city ?? initialCity,
    service: defaultService,
  }));
  const miniChoice=values.service===miniName ? mini?.snapshot:undefined;
  const miniHash=JSON.stringify(miniChoice);
  const initialMiniCity=useRef(mini?.city);
  useEffect(()=>{
    if(mini?.city && !initialMiniCity.current){
      initialMiniCity.current=mini.city;
      setValues(previous=>previous.city?previous:{...previous,city:mini.city});
    }
  },[mini?.city]);
  const wallSelection = useWallOffer();
  const quantity = wallAc && values.service === "ניקוי מזגנים" ? wallSelection?.count : null;
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const isSubmissionInFlightRef = useRef(false);
  const formRevisionRef = useRef(0);
  const submissionAttemptRef = useRef<ContactSubmissionAttempt | null>(null);
  const reportedSubmissionIdsRef = useRef(new Set<string>());
  const formRef = useRef<HTMLFormElement>(null);
  const [estimateSelection, setEstimateSelection] = useState("");
  const estimate = parsePropertyEstimate(estimateSelection);
  useEffect(() => {
    if (!wallAc && !miniHash) return;
    formRevisionRef.current += 1;
    submissionAttemptRef.current = null;
  }, [quantity, wallAc,miniHash]);

  useEffect(() => {
    const form = formRef.current;
    if (!form || !propertyEstimateEnabled) return;
    function applyEstimate(event: Event) {
      if (!(event instanceof CustomEvent) || isSubmissionInFlightRef.current) return;
      const next = parsePropertyEstimate(event.detail);
      if (!next) return;
      formRevisionRef.current += 1;
      submissionAttemptRef.current = null;
      setEstimateSelection(event.detail);
      setValues(current => ({ ...current, service: next.service.id }));
      setErrors(current => ({ ...current, service: undefined }));
      setSubmissionError("");
      setSubmitted(false);
    }

    form.addEventListener(propertyEstimateApplyEvent, applyEstimate);
    return () => form.removeEventListener(propertyEstimateApplyEvent, applyEstimate);
  }, [propertyEstimateEnabled]);

  function updateField(field: keyof FormState, value: string) {
    formRevisionRef.current += 1;
    submissionAttemptRef.current = null;
    setValues((current) => ({ ...current, [field]: value }));
    if (field === "service") {setEstimateSelection("");setAddon("");}
    if (field==="city") mini?.setCity?.(value);
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitted(false);
    setSubmissionError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmissionInFlightRef.current) {
      return;
    }

    const nextErrors: Partial<FormState> = {};

    if (!values.fullName.trim()) {
      nextErrors.fullName = "נא למלא שם מלא";
    }

    if (!values.phone.trim()) {
      nextErrors.phone = "נא למלא מספר טלפון";
    }

    if (!values.service) {
      nextErrors.service = "נא לבחור סוג שירות";
    }

    setErrors(nextErrors);

    const firstInvalidField = Object.keys(nextErrors)[0];
    if (firstInvalidField) {
      const field = event.currentTarget.elements.namedItem(firstInvalidField);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    if (review) {
      setAddon("");
      setSubmitted(true);
      return;
    }

    isSubmissionInFlightRef.current = true;
    mini?.setBusy?.(true);
    const submissionAttempt = getOrCreateContactSubmissionAttempt(
      submissionAttemptRef.current,
      formRevisionRef.current,
      () => crypto.randomUUID(),
      { analytics: hasAnalyticsConsent(), marketing: hasAdStorageConsent() },
    );
    submissionAttemptRef.current = submissionAttempt;
    const { submissionId, consent } = submissionAttempt;
    setIsSubmitting(true);
    setSubmitted(false);
    setSubmissionError("");

    try {
      // The local API route forwards the lead without exposing the CRM secret.
      const response = await postWebsiteLead({
          full_name: values.fullName,
          phone: values.phone,
          service: values.service,
          city: values.city,
          ...(miniChoice?{miniCentral:miniChoice}:{}),
          message: `עמוד הפנייה: ${window.location.pathname}\n${cassetteAc ? "בקשת הצעת מחיר לניקוי מזגן קסטה בתקרה.\n" : businessAc ? "פנייה עסקית: ניקוי מזגנים לעסקים, משרדים ומוסדות.\n" : ""}${quantity ? "כמות מזגנים עיליים באותו ביקור: " + quantity + "\n" : ""}${values.message}${addon?"\nנא לתמחר בנפרד גם "+addon:""}`,
          submissionId, consent,
          ...(estimateSelection ? { propertyEstimate: estimateSelection } : {}),
      });

      const result = (await response.json().catch(() => null)) as unknown;
      const responseError =
        result &&
        typeof result === "object" &&
        typeof (result as Record<string, unknown>).error === "string"
          ? (result as Record<string, string>).error
          : "";

      if (!response.ok) {
        throw new Error(
          responseError ||
            "אירעה שגיאה בשליחת הפרטים, נסו שוב או צרו קשר בוואטסאפ.",
        );
      }

      const outcome = parseContactLeadOutcome(result, submissionId);
      if (!outcome) {
        throw new Error(
          "אירעה שגיאה בשליחת הפרטים, נסו שוב או צרו קשר בוואטסאפ.",
        );
      }

      let alreadyReported = reportedSubmissionIdsRef.current.has(submissionId);
      if (!alreadyReported) {
        try {
          alreadyReported = hasReportedContactSubmission(
            window.sessionStorage,
            submissionId,
          );
        } catch {
          // In-memory reporting protection remains available in this component.
        }
      }

      reportEligibleContactLeadEvents({
        outcome,
        phone: values.phone,
        alreadyReported,
        reporters: {
          analyticsConsent: () => consent.analytics && hasAnalyticsConsent(),
          analyticsReady: () => window.__cleanBrothersGAConfigured === true && typeof window.gtag === "function",
          marketingConsent: () => consent.marketing && hasAdStorageConsent(),
          adsReady: () => typeof window.gtag === "function",
          metaReady: () => typeof window.fbq === "function",
          observe: (provider, state) => {
            window.dispatchEvent(new CustomEvent("cb:lead-dispatch", { detail: { provider, state } }));
          },
          reportGoogleAds: reportGoogleAdsLeadConversion,
          reportGoogleAnalytics: () =>
            trackGoogleAnalyticsEvent("generate_lead"),
          reportMeta: (eventId) => trackMetaPixelEvent("Lead", eventId),
          markReported: () => {
            reportedSubmissionIdsRef.current.add(submissionId);
            try {
              markContactSubmissionReported(
                window.sessionStorage,
                submissionId,
              );
            } catch {
              // Do not let unavailable storage affect the successful lead.
            }
          },
        },
      });

      setAddon("");
      setSubmitted(true);
      setValues({ ...initialState, service: defaultService,city:mini?.city??"" });
      setEstimateSelection("");
      submissionAttemptRef.current = null;
      formRevisionRef.current += 1;
    } catch (error) {
      // Keep the entered details available so the customer can retry easily.
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "אירעה שגיאה בשליחת הפרטים, נסו שוב או צרו קשר בוואטסאפ.",
      );
    } finally {
      isSubmissionInFlightRef.current = false;
      mini?.setBusy?.(false);
      setIsSubmitting(false);
    }
  }

  return (
    <form data-clarity-mask="true"
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="card-lift rounded-[1.5rem] border theme-card p-5 sm:rounded-[2rem] sm:p-8"
    >
      <div className="mb-5 border-b border-slate-200 pb-4 sm:mb-7 sm:pb-5">
        <p className="text-sm font-black text-turquoise-dark">טופס מהיר</p>
        <h2 className="mt-2 text-xl font-black sm:text-2xl">
          מעדיפים שנחזור אליכם?
        </h2>
        <p className="mt-2 text-sm leading-7 theme-muted sm:text-base">
          {cassetteAc
            ? "השאירו שם וטלפון. ציינו כמה יחידות קסטה יש, היכן הן מותקנות ומה גובה התקרה המשוער."
            : businessAc
            ? "השאירו שם וטלפון לקבלת הצעת מחיר לעסק. אפשר לציין סוג עסק, מספר מזגנים וניקוי חד פעמי או תקופתי."
            : values.service === miniName
            ? "אין צורך בתמונה כדי להשאיר פנייה. השאירו שם וטלפון ונחזור אליכם לתיאום. נבדוק יחד את הגישה למזגן ואת היקף הניקוי."
            : propertyCleaningHub || propertyCleaning
              ? "השאירו שם וטלפון ונחזור לבדיקת היקף העבודה והזמינות. אפשר לצרף תמונות בוואטסאפ."
              : "אפשר להשאיר פרטים כאן, אבל לקבלת הערכת מחיר מדויקת ומהירה יותר כדאי לשלוח תמונה בוואטסאפ."}
        </p>
      </div>

      {miniChoice && <p className="mc-summary" role="status">{miniChoice.total===null?"הבחירה תישלח לבירור פרטני":miniChoice.systems+" × "+miniMoney(MINI.unit)+(miniChoice.ducts==="upTo6"?" + "+miniMoney(MINI.bundle)+" לתעלות":"")+" · "+miniMoney(miniChoice.total)+" כולל מע״מ"} · <a href="#mini-pricing">שינוי הבחירה</a></p>}
      {estimate && <div role="status" className="mb-5 rounded-xl border border-turquoise/30 bg-turquoise/10 p-3 text-sm leading-7">
        <p>{getPropertyEstimateSummary(estimate)}</p>
        <button type="button" disabled={isSubmitting} className="min-h-11 font-bold underline underline-offset-4" onClick={() => {
          formRevisionRef.current += 1;
          submissionAttemptRef.current = null;
          setEstimateSelection("");
          setSubmitted(false);
        }}>הסרת פרטי המחשבון מהפנייה</button>
      </div>}

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <label className="grid gap-2 font-bold">
          שם מלא
          <input
            id="fullName"
            name="fullName"
            className="field"
            type="text"
            autoComplete="name"
            aria-required="true"
            value={values.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            placeholder="ישראל ישראלי"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
          />
          {errors.fullName ? (
            <span id="fullName-error" className="text-sm text-red-600">
              {errors.fullName}
            </span>
          ) : null}
        </label>

        <label className="grid gap-2 font-bold">
          טלפון
          <input
            id="phone"
            name="phone"
            className="field"
            type="tel"
            autoComplete="tel"
            aria-required="true"
            value={values.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            placeholder="0559577731"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "phone-error" : undefined}
          />
          {errors.phone ? (
            <span id="phone-error" className="text-sm text-red-600">
              {errors.phone}
            </span>
          ) : null}
        </label>

        <label className="grid gap-2 font-bold">
          סוג השירות
          <select
            id="service"
            name="service"
            aria-required="true"
            className="field"
            value={values.service}
            onChange={(event) => {setAddon(""); updateField("service", event.target.value)}}
            aria-invalid={Boolean(errors.service)}
            aria-describedby={errors.service ? "service-error" : undefined}
          >
            <option value="" disabled>
              בחרו שירות
            </option>
            {availableServices.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {errors.service ? (
            <span id="service-error" className="text-sm text-red-600">
              {errors.service}
            </span>
          ) : null}
        </label>

        {["ניקוי ספות","ניקוי מזגנים"].includes(values.service) && <label className="flex items-center gap-2">
          <input type="checkbox" checked={!!addon} onChange={e=>{formRevisionRef.current++;setAddon(e.target.checked?(values.service==="ניקוי ספות"?"ניקוי מזגנים":"ניקוי ספות"):"")}}/>
          אשמח לתמחור נפרד גם עבור {values.service==="ניקוי ספות"?"ניקוי מזגנים":"ניקוי ספות"} באותו ביקור
        </label>}
        <label className="grid gap-2 font-bold">
          עיר (לא חובה)
          <input
            id="city"
            name="city"
            className="field"
            type="text"
            autoComplete="address-level2"
            value={values.city}
            onChange={(event) => updateField("city", event.target.value)}
            placeholder="לדוגמה: תל אביב"
          />
        </label>

        {wallAc && values.service === "ניקוי מזגנים" && <div className="sm:col-span-2"><WallRequest /></div>}
        <label className="grid gap-2 font-bold sm:col-span-2">
          הודעה (לא חובה)
          <textarea
            id="message"
            name="message"
            className="field min-h-32 resize-none"
            value={values.message}
            onChange={(event) => updateField("message", event.target.value)}
            placeholder={wallAc && values.service === "ניקוי מזגנים"
              ? "כמה מזגנים עיליים תרצו לנקות? אפשר לציין גם מה מפריע לכם במזגן."
              : cassetteAc ? "יישוב, מספר יחידות קסטה, גובה התקרה והגישה מתחת לכל יחידה" : businessAc ? "סוג העסק, מספר המזגנים, סוגי המערכות וניקוי חד פעמי או תקופתי" : values.service === miniName ? "אפשר לציין מה מפריע לכם במזגן, אם תרצו ניקוי תעלות או אם יש קושי בגישה." : propertyCleaning ? propertyCleaning.quotePrompt : propertyCleaningHub ? "יישוב, גודל הנכס ומועד הניקיון המבוקש" : "כתבו בקצרה מה תרצו לנקות ומה מצב הריפוד"}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        aria-label={review ? undefined : "שליחת פנייה באתר CleanBrothers"}
        className="btn-primary mt-5 inline-flex disabled:cursor-not-allowed disabled:opacity-60 sm:mt-7"
      >
        {review ? "בדיקת הפנייה ב־Preview" : isSubmitting ? "שולח..." : "שליחת פנייה"}
      </button>

      {submissionError ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-700"
        >
          {submissionError}
        </p>
      ) : submitted ? (
        <p role="status" className="mt-4 rounded-2xl bg-turquoise/15 p-4 text-sm font-bold text-turquoise-dark">
          {review ? "הטופס תקין. ב־Preview הפרטים לא נשלחים ל־CRM." : "הפרטים נשלחו בהצלחה. נחזור אליכם בהקדם."}
        </p>
      ) : (
        <p className="mt-4 text-sm theme-muted">
          {review ? "אפשר לבדוק כאן את מילוי הטופס ופרטי המחשבון." : "לאחר השליחה הפרטים יועברו ישירות לצוות CleanBrothers."}
        </p>
      )}
    </form>
  );
}
