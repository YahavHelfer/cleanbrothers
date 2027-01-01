// Identical, versioned offer in both services. Apply only to a new mini visit.
export const MINI = { version:"mini-450-v1", unit:450, bundle:440, maxSystems:4, maxDucts:6 } as const;
export type MiniSelection = {systems:1|2|3|4|"more"|"unknown";ducts:"none"|"upTo6"|"over6"|"unknown"|"only";ductCount?:number;accessCheck?:boolean};
export type MiniSnapshot = MiniSelection & {version:typeof MINI.version;total:number|null};
export function miniQuote(x:MiniSelection):MiniSnapshot {
  const {systems,ducts,ductCount,accessCheck}=x;
  if (![1,2,3,4,"more","unknown"].includes(systems) || !["none","upTo6","over6","unknown","only"].includes(ducts) ||
    (accessCheck!==undefined && typeof accessCheck!=="boolean") ||
    (ductCount!==undefined && (!Number.isSafeInteger(ductCount) || ductCount<1 || ducts==="none" || ducts==="unknown" ||
      (ducts==="upTo6" && ductCount>MINI.maxDucts) || (ducts==="over6" && ductCount<=MINI.maxDucts)))) throw new Error("MINI_INVALID");
  const total=typeof systems==="number" && !accessCheck && (ducts==="none" || ducts==="upTo6")
    ? systems*MINI.unit+(ducts==="upTo6"?MINI.bundle:0) : null;
  return {systems,ducts,...(ductCount!==undefined?{ductCount}:{}),...(accessCheck?{accessCheck:true}:{}),version:MINI.version,total};
}
export function verifyMini(input:unknown):MiniSnapshot {
  if (!input || typeof input!=="object" || Array.isArray(input) || Object.keys(input).some(k=>!["systems","ducts","ductCount","accessCheck","version","total"].includes(k))) throw new Error("MINI_INVALID");
  const x=input as MiniSnapshot, result=miniQuote(x);
  if(x.version!==result.version || x.total!==result.total) throw new Error("MINI_STALE");
  return result;
}
