import {MiniPage,miniMetadata} from "@/components/MiniPage";
import { localPages } from "@/content/local-services";
import { lookup } from "@/components/LocalServicePage";

type Props = {params:Promise<{city:string}>};
export const dynamicParams=false;
export function generateStaticParams(){
  return localPages.filter(p=>p.topic==="mini").map(p=>({city:p.slug}));
}
export async function generateMetadata({params}:Props){
  return miniMetadata(lookup("mini",(await params).city));
}
export default async function Page({params}:Props){
  return <MiniPage local={lookup("mini",(await params).city)}/>;
}
