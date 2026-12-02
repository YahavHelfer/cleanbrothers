import { ServiceLandingPage, buildServiceLandingMetadata } from "@/components/ServiceLandingPage";
import { propertyCleaningLandings } from "@/data/propertyCleaningCopy";

const config = propertyCleaningLandings["contractor-apartment-cleaning"];
export const metadata = buildServiceLandingMetadata(config);

export default function Page() {
  return <ServiceLandingPage config={config} />;
}
