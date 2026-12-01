import Link from "next/link";
import { wallMountedAcServiceRegions } from "@/config/service-areas";
import { localAcCityLinks, publishedLocalAcLinks } from "@/content/local-ac-pilot";

export function PublishedAcCityLinks({ currentPath, preview = false }: {
  currentPath?: string;
  preview?: boolean;
} = {}) {
  const cityLinks = new Map<string, string>(
    (preview ? localAcCityLinks : publishedLocalAcLinks).map(({ name, path }) => [name, path]),
  );
  return (
    <nav aria-label="ניקוי מזגנים לפי אזור" className="mt-6 grid gap-3 sm:grid-cols-2">
      {wallMountedAcServiceRegions.map(({ name, areas }) => {
        const items = areas.map((area) => ({
          area,
          href: cityLinks.get(area === "תל אביב-יפו" ? "תל אביב" : area),
        })).filter(({ href }) => !currentPath || (href && href !== currentPath));

        if (!items.length) return null;

        return (
          <div key={name} className="theme-card rounded-2xl border p-4">
            <p className="font-black">{name}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {items.map(({ area, href }) => (
                <li key={area} className="rounded-full border border-turquoise/20 bg-turquoise/[0.08] px-3 py-1.5 text-sm">
                  {href ? <Link className="font-bold underline underline-offset-2" href={href}>{area}</Link> : area}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
