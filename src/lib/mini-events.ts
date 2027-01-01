import { hasAnalyticsConsent } from "./consent";
import { GA4_MEASUREMENT_ID } from "./google-analytics";
import type { MiniSnapshot } from "./mini-price";
export function miniEvent(eventName:"mini_systems"|"mini_ducts"|"mini_review"|"mini_video_step"|"mini_contact_start",q:MiniSnapshot,review:boolean,step?:number){
  try {
    if(!["mini_systems","mini_ducts","mini_review","mini_video_step","mini_contact_start"].includes(eventName) || (step!==undefined&&(!Number.isInteger(step)||step<1||step>8)) || review || typeof window==="undefined" || !hasAnalyticsConsent() || typeof window.gtag!=="function")return;
    window.gtag("event",eventName,{send_to:GA4_MEASUREMENT_ID,systems:String(q.systems),ducts:q.ducts,action:q.total===null?"review":"package",...(step?{step}:{})});
  }catch{ /* measurement must never block a request */ }
}
