import { apartmentCities } from "@/content/apartment-cities";
import { apartmentEntry, ApartmentCity, apartmentMetadata } from "@/components/ApartmentCity";

type Props = {params:Promise<{city:string}>};
const prefix="/contractor-apartment-cleaning/";
export const dynamicParams=false;
export function generateStaticParams(){
  return apartmentCities.filter(p=>p.path.startsWith(prefix)).map(p=>({city:p.slug}));
}
export async function generateMetadata({params}:Props){
  const slug=(await params).city;

  return apartmentMetadata(apartmentEntry(prefix+slug));
}
export default async function Page({params}:Props){
  const slug=(await params).city;

  return <ApartmentCity p={apartmentEntry(prefix+slug)}/>;
}
