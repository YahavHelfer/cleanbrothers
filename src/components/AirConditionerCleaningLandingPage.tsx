import { TeamCleaningTour } from "./TeamCleaningTour";
import { isAcPriceAlignmentPreview } from "@/lib/local-ac-preview";
import type { SharedServiceImage } from "@/cms/service-images/model";
import { AirConditionerCleaningView } from "./AirConditionerCleaningView";
import { ContactForm } from "./ContactForm";
import { GoogleCallTrackingNumber } from "./GoogleCallTrackingNumber";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { serviceRegistry } from "@/content/service-registry";
import type { AirConditionerCleaningContent } from "@/cms/content/special-model";
import type { ResolvedMedia } from "@/cms/media/model";
import { acBaseline } from "@/cms/content/special-baseline";
export function AirConditionerCleaningLandingPage({content = acBaseline, media, serviceImages, bookingHref}:{content?:AirConditionerCleaningContent;media?:ResolvedMedia[];serviceImages?:SharedServiceImage[];bookingHref?:string}) {
 const preview = isAcPriceAlignmentPreview();
 const whatsappHref = getWhatsAppLink("היי, אשמח לשלוח תמונה של המזגן ולקבל הערכת מחיר לניקוי מזגן.");
 const tour = preview ? null : <TeamCleaningTour service="air-conditioner-cleaning" whatsappHref={whatsappHref} whatsappService="ניקוי מזגנים" />;
 return <AirConditionerCleaningView preview={preview} tour={tour} content={content} media={media} serviceImages={serviceImages} bookingHref={bookingHref} contact={<ContactForm initialService={serviceRegistry["air-conditioner-cleaning"].crmName} />} phone={<GoogleCallTrackingNumber />} phoneHref="tel:0559577731" whatsappHref={whatsappHref} popup={null} multipleUnitsHref={getWhatsAppLink("היי, יש לי כמה מזגנים בבית. אשמח לשלוח את כל התמונות ולקבל הערכה מרוכזת.")} />;
}
