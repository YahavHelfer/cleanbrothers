import { miniCentralServiceAreas,wallMountedAcServiceAreas } from "../config/service-areas";
import { MINI, miniQuote, type MiniSnapshot, type MiniSelection } from "./mini-price";
export const miniKey="mini-central-air-conditioner-cleaning";
export const miniName="ניקוי מזגן מיני מרכזי";
export const miniMoney=(v:number)=>v.toLocaleString("en-US")+" ₪";
export const miniCities=[...new Set([...miniCentralServiceAreas,...wallMountedAcServiceAreas,"תל אביב"])];
// Send only a recognised locality, never the free text or an address to the redirect.
export function miniCode(q:MiniSnapshot,city:string){
  return [q.version,q.systems,q.ducts,q.ductCount??"",q.accessCheck?"1":"0",miniCities.includes(city.trim())?city.trim():""].join("|");
}
export function miniMessage(code?:string|null){
  if(!code||code.length>125) return null;
  try{
    const [v,n,d,count,access,city]=code.split("|");
    if(v!==MINI.version) return null;
    const q=miniQuote({systems:(/^[1-4]$/.test(n)?Number(n):n) as MiniSelection["systems"],ducts:d as MiniSelection["ducts"],ductCount:count?Number(count):undefined,accessCheck:access==="1"});
    if(miniCode(q,city)!==code) return null;
    const where=city?" ב"+city:"";
    const units=q.systems==="unknown"?"מספר המערכות לבירור":q.systems==="more"?"מעל 4 מערכות":q.systems===1?"מערכת אחת":q.systems+" מערכות";
    const add=({none:"ללא ניקוי פנימי של התעלות",upTo6:"כולל ניקוי פנימי של "+(q.ductCount===1?"תעלה אחת":q.ductCount?q.ductCount+" תעלות":"עד 6 תעלות")+" בסך הכול בביקור",over6:"יותר משש תעלות"+(q.ductCount?" ("+q.ductCount+")":""),unknown:"לא ידוע כמה תעלות יש",only:"מעוניינים בתעלות בלבד"})[q.ducts];
    return "היי, אשמח "+(q.total===null?"לבדוק התאמה למיני מרכזי":"לתאם ניקוי מיני מרכזי")+where+". "+(q.ducts==="only"?"":units+", ")+add+"."+(q.accessCheck?" יש קושי בגישה.":"")+(q.total===null?" אפשר לבדוק יחד?":" המחיר שבחרתי באתר הוא "+miniMoney(q.total)+" כולל מע״מ. מתי אפשר לתאם?");
  }catch{return null}
}
