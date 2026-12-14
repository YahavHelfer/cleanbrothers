import { localPages } from "@/content/local-services";
import { lookup, localMetadata, LocalServicePage } from "@/components/LocalServicePage";

type Props = {params:Promise<{city:string}>};
export const dynamicParams=false;
export function generateStaticParams(){
  return localPages.filter(p=>p.topic==="property").map(p=>({city:p.slug}));
}
export async function generateMetadata({params}:Props){
  return localMetadata(lookup("property",(await params).city));
}
export default async function Page({params}:Props){
  return <LocalServicePage entry={lookup("property",(await params).city)}/>;
}
