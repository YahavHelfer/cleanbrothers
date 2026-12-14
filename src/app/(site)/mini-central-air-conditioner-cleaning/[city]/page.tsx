import { localPages } from "@/content/local-services";
import { lookup, localMetadata, LocalServicePage } from "@/components/LocalServicePage";

type Props = {params:Promise<{city:string}>};
export const dynamicParams=false;
export function generateStaticParams(){
  return localPages.filter(p=>p.topic==="mini").map(p=>({city:p.slug}));
}
export async function generateMetadata({params}:Props){
  return localMetadata(lookup("mini",(await params).city));
}
export default async function Page({params}:Props){
  return <LocalServicePage entry={lookup("mini",(await params).city)}/>;
}
