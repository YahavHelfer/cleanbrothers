import { ServiceAreaGroups } from "@/components/ServiceAreaGroups";
import { wallMountedAcServiceAreas } from "@/config/service-areas";
import { localAcCityLinks, publishedLocalAcLinks } from "@/content/local-ac-pilot";

export function PublishedAcCityLinks({ currentPath, preview = false, areas = wallMountedAcServiceAreas }: {
  currentPath?: string;
  preview?: boolean;
  areas?: readonly string[];
} = {}) {
  const cityLinks = new Map<string, string>(
    (preview ? localAcCityLinks : publishedLocalAcLinks)
      .filter(({ path }) => path !== currentPath)
      .map(({ name, path }) => [name, path]),
  );
  const visibleAreas = currentPath
    ? areas.filter((area) => cityLinks.has(area === "תל אביב-יפו" ? "תל אביב" : area))
    : areas;
  return (
    <nav aria-label="ניקוי מזגנים לפי אזור">
      <ServiceAreaGroups areas={visibleAreas} cityLinks={cityLinks} />
    </nav>
  );
}
