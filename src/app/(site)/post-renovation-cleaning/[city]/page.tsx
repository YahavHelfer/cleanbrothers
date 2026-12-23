import { apartmentCities } from "@/content/apartment-cities";
import { apartmentEntry, ApartmentCity, apartmentMetadata } from "@/components/ApartmentCity";
import { localPages } from "@/content/local-services";
import { lookup, localMetadata, LocalServicePage } from "@/components/LocalServicePage";
type Props = {params:Promise<{city:string}>};
const prefix="/post-renovation-cleaning/";
export const dynamicParams=false;
export function generateStaticParams(){
  return [...localPages,...apartmentCities].filter(p=>p.path.startsWith(prefix)).map(p=>({city:p.slug}));
}
export async function generateMetadata({params}:Props){
  const slug=(await params).city;
  if(localPages.some(p=>p.path===prefix+slug)) return localMetadata(lookup("property",slug));
  return apartmentMetadata(apartmentEntry(prefix+slug));
}
export default async function Page({params}:Props){
  const slug=(await params).city;
  if(localPages.some(p=>p.path===prefix+slug)) return <LocalServicePage entry={lookup("property",slug)}/>;
  return <ApartmentCity p={apartmentEntry(prefix+slug)}/>;
}
