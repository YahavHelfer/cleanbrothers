"use client";
import { observeWall } from "@/lib/wall-diagnostic";
import {useEffect,useRef} from "react";
import {usePathname} from "next/navigation";
import {getStoredConsent,subscribeToConsentChanges} from "@/lib/consent";
import { contactFunnelService } from "@/lib/contact-funnel-service";

export function recordStage(sourceService:string,stage:string){
  try{
    const service = contactFunnelService(sourceService);
    if(getStoredConsent()!=="accepted" || !service)return;
    void fetch("/api/contact-stages?"+new URLSearchParams({stage,service}),{method:"POST",keepalive:true,referrerPolicy:"no-referrer"}).catch(()=>{});
  }catch{/* Optional measurement. */}
}
type Clarity=((...args:unknown[])=>void)&{q?:unknown[][]};
function syncClarity(allowed:boolean){
  const id=process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
  if(!id||!/^\w+$/.test(id))return;
  const w=window as Window & {clarity?:Clarity};
  if(!allowed){
    if(w.clarity){
      w.clarity("consentv2",{analytics_Storage:"denied",ad_Storage:"denied"});
      w.clarity("stop");
    }
    return;
  }
  if(!w.clarity){
    const queue:unknown[][]=[];
    w.clarity=Object.assign((...args:unknown[])=>{queue.push(args)},{q:queue});
    const tag=document.createElement("script");
    tag.async=true;tag.src="https://www.clarity.ms/tag/"+id;
    document.head.appendChild(tag);
  }
  w.clarity("consentv2",{analytics_Storage:"granted",ad_Storage:"denied"});
}
export default function SiteFunnel(){
  const path=usePathname();
  const last=useRef("");
  useEffect(() => observeWall(path), [path]);
  useEffect(()=>{
    const sync=()=>{
      const allowed=getStoredConsent()==="accepted";
      if(allowed && last.current!==path){
        last.current=path;
        recordStage(path.replace(/^\/|\/$/g,""),"page_view");
      }
      syncClarity(allowed);
    };
    sync();return subscribeToConsentChanges(sync);
  },[path]);
  return null;
}
