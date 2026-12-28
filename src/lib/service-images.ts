// Both apartment comparisons show the same pair of images. Use the same
// responsive candidates in both so the browser can reuse the first download.
export const apartmentComparisonSizes = "(min-width: 768px) 710px, 92vw";

export type ServiceImageSource = {
  image?: string;
  images?: readonly string[];
};

export function getServiceImages({
  image,
  images,
}: ServiceImageSource): string[] {
  return Array.from(
    new Set((images !== undefined ? images : image ? [image] : []).filter(Boolean)),
  );
}

export function getPrimaryServiceImage(source: ServiceImageSource): string {
  return getServiceImages(source)[0] ?? "";
}
