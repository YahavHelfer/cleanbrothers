import Link from "next/link";
import { formatPropertyStartingPrice } from "@/content/property-cleaning-pricing";
import { propertyCleaningServices } from "@/content/property-cleaning-services";

export function PropertyCleaningLinks({ preview = false }: { preview?: boolean }) {
  return (
    <section aria-label="שירותי ניקיון לדירות ולבתים">
      <h2 className="text-2xl font-black sm:text-3xl">שירותי ניקיון לדירות ולבתים</h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {propertyCleaningServices.map(service => (
          <li key={service.key} className="rounded-2xl border theme-card p-5">
            <h3 className="text-lg font-black">
              {preview ? service.label : <Link href={service.href} className="underline decoration-turquoise-dark underline-offset-4">{service.label}</Link>}
            </h3>
            <p className="mt-2 leading-7 theme-muted">{service.description}</p>
            <p className="mt-2 text-sm font-bold theme-muted">
              {service.id === "contractor_apartment" && "לדירה בודדת "}
              {formatPropertyStartingPrice(service.id)}, כולל מע״מ
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
