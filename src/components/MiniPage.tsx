import { buildMetadata } from "@/lib/seo";
import { isSiteReview } from "@/lib/site-review";
import { miniKey,miniName } from "@/lib/mini-message";
import { MINI } from "@/lib/mini-price";
import { miniDescription,unit } from "@/content/mini-copy";
import { MiniService } from "./MiniService";
import { buildPageServiceJsonLd } from "@/lib/structured-data";
import { businessConfig } from "@/config/business";
import { JsonLd } from "./JsonLd";
import type {localPages} from "@/content/local-services";
type Entry=typeof localPages[number];
export function miniMetadata(local?:Entry){
 const name=local?.title??miniName;
 const path=local?.path??"/"+miniKey;
 return {...buildMetadata({title:name+" ב־"+unit+" | Clean Brothers",description:(local?local.focus+" ":"")+miniDescription,path,
  image:{url:"/mini/service.webp",alt:"המחשת גישה למסנן מיני מרכזי דרך פתח השירות"}}),keywords:null,...(isSiteReview()?{robots:{index:false,follow:false}}:{})};
}
export function MiniPage({local}:{local?:Entry}){
 const path=local?.path??"/"+miniKey, title=local?.title??miniName;
 const url=businessConfig.siteUrl+path;
 const schema={...buildPageServiceJsonLd({serviceName:title,path,intro:miniDescription}),...(local?{areaServed:{"@type":"City",name:local.city}}:{}),
   offers:[{name:"ניקוי מערכת מיני מרכזית אחת כולל פתחים, ללא ניקוי פנים התעלות",price:MINI.unit},
     {name:"מערכת מיני מרכזית אחת עם ניקוי פנימי של עד שש תעלות בביקור",price:MINI.unit+MINI.bundle}].map(o=>({"@type":"Offer",...o,priceCurrency:"ILS",url:url+"#mini-pricing",priceSpecification:{"@type":"PriceSpecification",valueAddedTaxIncluded:true,price:o.price,priceCurrency:"ILS"}}))};
 const crumbs=[["בית","/"],[miniName,"/"+miniKey],...(local?[[local.city,local.path]]:[])];
 return <><JsonLd id="mini-service" data={schema}/><JsonLd id="mini-trail" data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:crumbs.map(([name,p],i)=>({"@type":"ListItem",position:i+1,name,item:businessConfig.siteUrl+p}))}}/>
 <MiniService local={local} review={isSiteReview()}/></>;
}
