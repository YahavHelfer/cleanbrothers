"use client";
import {useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {postWebsiteLead} from "./ContactForm";
import {parseContactLeadOutcome} from "@/lib/contact-lead-contract";
import {type ContactSubmissionAttempt,getOrCreateContactSubmissionAttempt,hasReportedContactSubmission,markContactSubmissionReported,reportEligibleContactLeadEvents} from "@/lib/contact-lead-submission";
import {trackGoogleAnalyticsEvent} from "@/lib/google-analytics";
import {reportGoogleAdsLeadConversion} from "@/lib/google-ads";
import {trackMetaPixelEvent} from "@/lib/meta-pixel";
import {hasAnalyticsConsent,hasAdStorageConsent} from "@/lib/consent";
import styles from "./PropertyGuide.module.css";

const formats:Record<string,string>={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};
export default function PropertyDirect({service,code,onSaved}:{service:string,code:string,onSaved:()=>void}){
  const attempt=useRef<(ContactSubmissionAttempt & { requestKey: string }) | null>(null);
  const pending=useRef(false);
  const reported=useRef("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(pending.current||busy||saved)return;
    const form=new FormData(event.currentTarget);
    const video=form.get("clip");
    const clip=video instanceof File && video.size?video:null;
    if(clip && (!formats[clip.type] || clip.size>48*1024*1024)){
      setError("בחרו סרטון MP4, MOV או WebM עד 48 MB, או הסירו אותו ושלחו את הבקשה בלעדיו.");
      return;
    }
    pending.current=true;setBusy(true);setError("");
    try{
      const phone=String(form.get("phone") ?? "").trim().replace(/[ ()-]/g,"").replace(/^\+972/,"0");
      const fullName=String(form.get("full_name") ?? "").trim();
      const city=String(form.get("city") ?? "").trim();
      // Compare the submitted values, including quote changes outside this form.
      // Keep this key only in component memory while awaiting acknowledgement.
      // Browsers can wrap the same selected file in a new File on each submit.
      const requestKey=JSON.stringify([service,code,fullName,phone,city,
        clip && [clip.name,clip.type,clip.size,clip.lastModified]]);
      const previous=attempt.current;
      const revision=previous ? previous.formRevision + Number(previous.requestKey !== requestKey) : 0;
      const next=getOrCreateContactSubmissionAttempt(previous, revision, () => crypto.randomUUID(),
        { analytics: hasAnalyticsConsent(), marketing: hasAdStorageConsent() });
      attempt.current = { ...next, requestKey };
      const { submissionId, consent } = attempt.current;
      const response=await postWebsiteLead({service,submissionId,consent,phone,full_name:fullName,city,
          propertyBrief:code,briefVideo:clip?formats[clip.type]:undefined});
      const result=await response.json();
      const outcome=parseContactLeadOutcome(result,submissionId);
      if(!response.ok||!outcome){setError(result.error||"השליחה נכשלה. נסו שוב או עברו לוואטסאפ.");return}
      attempt.current=null;
      setSaved("הבקשה התקבלה. הצוות יחזור אליכם לתיאום.");
      // A storage or callback exception after a confirmed write is not a failed submission.
      let alreadyReported = reported.current === submissionId;
      try { alreadyReported ||= hasReportedContactSubmission(window.sessionStorage, submissionId); }
      catch { /* the in-memory guard remains available */ }
      reportEligibleContactLeadEvents({
        outcome, phone, alreadyReported,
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
          reportGoogleAnalytics: () => trackGoogleAnalyticsEvent("generate_lead"),
          reportMeta: id => trackMetaPixelEvent("Lead", id),
          markReported: () => {
            reported.current = submissionId;
            markContactSubmissionReported(window.sessionStorage, submissionId);
          },
        },
      });
      try { onSaved(); } catch { /* the confirmed request stays saved */ }
      if(clip){
        setSaved("הבקשה התקבלה. הסרטון עולה, השאירו את העמוד פתוח…");
        try{
          const {anon,path,token}=result.upload;
          const {createClient}=await import("@supabase/supabase-js");
          const db=createClient("https://qokukjfnlmjtggbddhkm.supabase.co",anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
          const {error}=await db.storage.from("property-brief-videos").uploadToSignedUrl(path,token,clip,{contentType:clip.type,upsert:false});
          if(error)throw error;
          setSaved("הבקשה והסרטון התקבלו. נחזור אליכם לתיאום.");
        }catch{setSaved("הבקשה התקבלה, אבל הסרטון לא עלה. אפשר לצרף אותו בוואטסאפ למטה. אין צורך למלא שוב את הטופס.")}
      }
    }catch{setError("לא הצלחנו לאשר שהפנייה התקבלה. נסו שוב או עברו לוואטסאפ.")}
    finally{pending.current=false;setBusy(false)}
  }
  if(saved)return <div role="status" className={styles.direct}>{saved}</div>;
  return <details className={styles.direct} data-clarity-mask="true">
    <summary>שליחת בקשה באתר עם אפשרות לצירוף סרטון</summary>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>שם מלא<input required name="full_name" autoComplete="name" maxLength={100}/></label>
        <label>טלפון<input required type="tel" dir="ltr" name="phone" autoComplete="tel" maxLength={20}/></label>
        <label>יישוב<input required name="city" autoComplete="address-level2" maxLength={80}/></label>
        <label>סרטון קצר מהנכס (לא חובה)<input type="file" name="clip" accept="video/mp4,video/quicktime,video/webm"/></label>
        <small>מומלץ לצלם 20–30 שניות, עד 48 MB. צלמו רק את אזורי הניקיון, ללא אנשים ומסמכים. הסרטון יישמר באופן פרטי עם הפנייה לצורך הכנת ההצעה. <Link href="/privacy-policy">מדיניות פרטיות</Link></small>
        {error && <p role="alert">{error}</p>}
        <button type="submit">{busy?"שולחים…":"שליחת הפרטים לקבלת הצעה"}</button>
      </fieldset>
    </form>
  </details>
}
