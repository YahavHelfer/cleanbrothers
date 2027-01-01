"use client";
import { useState } from "react";
import { mattressPrices as prices } from "@/content/upholstery-prices";

const sizes = [
  ["single","יחיד"], ["smallDouble","מיטה וחצי"], ["double","זוגי"], ["youth","מיטת נוער"]
] as const;

export function MattressQuote() {
  const [size, setSize] = useState<typeof sizes[number][0]>("single");
  const [both, setBoth] = useState(false);
  const amount = size === "youth" ? prices.youth : prices[size][both ? "both" : "one"];
  return <section id="mattress-quote" aria-labelledby="mattress-heading" className="cb-quote-card">
    <h2 id="mattress-heading">כמה יעלה לנקות את המזרן?</h2>
    <fieldset><legend>גודל המזרן</legend>
      <div>{sizes.map(([id,label])=><button key={id} type="button" aria-pressed={size===id} onClick={()=>setSize(id)}>{label}</button>)}</div>
    </fieldset>
    {size!=="youth" && <fieldset><legend>איזה חלק לנקות?</legend>
      <div><button type="button" aria-pressed={!both} onClick={()=>setBoth(false)}>צד אחד</button>
        <button type="button" aria-pressed={both} onClick={()=>setBoth(true)}>שני הצדדים</button></div>
    </fieldset>}
    <div className="cb-result" role="status" aria-live="polite" aria-atomic="true">
      <span>{size==="youth"?"מיטת נוער · היקף לפי תמונה":(size==="single"?"מזרן יחיד":size==="double"?"מזרן זוגי":"מיטה וחצי")+(both?" · שני צדדים":" · צד אחד")}<small>כולל מע״מ</small></span>
      <strong>{amount} ₪</strong>
    </div>
    <p>החישוב להמחשה. בפנייה ציינו את גודל המזרן וצרפו תמונה של הכתם.</p>
    <a className="cb-request" href="#contact-form">לבקשת תיאום</a>
  </section>;
}
