import {MiniPage,miniMetadata} from "@/components/MiniPage";
import {getPublicActivePromotion} from "@/cms/schedules/public-source";
import {PublicScheduledPromotion} from "@/cms/schedules/PublicScheduledPromotion";
import {isUnalignedAcOffer} from "@/content/ac-price-revision";
import {isSiteReview} from "@/lib/site-review";
export const generateMetadata=()=>miniMetadata();
export default async function ServicePage(){
 const active = isSiteReview()?null:await getPublicActivePromotion("service","mini-central-air-conditioner-cleaning");
 return <>{active&&!isUnalignedAcOffer(active)&&<PublicScheduledPromotion active={active}/>}<MiniPage/></>;
}
