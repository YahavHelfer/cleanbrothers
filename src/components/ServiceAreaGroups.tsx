import Link from "next/link";
import { groupServiceAreas } from "@/config/service-areas";

export function ServiceAreaGroups({ areas, cityLinks }: {
  areas: readonly string[];
  cityLinks?: ReadonlyMap<string, string>;
}) {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {groupServiceAreas(areas).map(({ name, areas }) => (
        <div key={name} className="theme-card rounded-2xl border p-4">
          <p className="font-black">{name}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {areas.map((area) => {
              const href = cityLinks?.get(area === "תל אביב-יפו" ? "תל אביב" : area);
              return (
                <li key={area} className="rounded-full border border-turquoise/20 bg-turquoise/[0.08] px-3 py-1.5 text-sm">
                  {href ? <Link className="font-bold underline underline-offset-2" href={href} prefetch={false}>{area}</Link> : area}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
