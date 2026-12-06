const variants = {
  "f6823dda-2913-4c64-a321-c4e2d19f2f4d": { file: "window", largeWidth: 1086 },
  "72ae28c1-7be4-4e1a-b7db-53fc0e5d14f7": { file: "carpet", largeWidth: 1100 },
  "dd1c2065-b584-4421-b403-7ca5a68cf278": { file: "ac", largeWidth: 1086 },
  "db546ce9-3778-4ff9-8b79-49f69e391723": { file: "mattress", largeWidth: 1086 },
} as const;

function heroVariant(id: string) {
  return Object.hasOwn(variants, id) ? variants[id as keyof typeof variants] : undefined;
}

export function heroAvifSrcSet(src: string) {
  const id = src.startsWith("/cms-media/") ? src.slice("/cms-media/".length) : "";
  const entry = heroVariant(id);
  return entry ? `${src}?hero=780 780w, ${src}?hero=large ${entry.largeWidth}w` : undefined;
}

export function heroAvifFilename(id: string, variant: string | null) {
  const entry = heroVariant(id);
  if (!entry || (variant !== "780" && variant !== "large")) return undefined;
  return `${entry.file}-${variant === "large" ? 1100 : 780}.avif`;
}
