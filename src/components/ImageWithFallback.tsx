"use client";

import Image from "next/image";
import { useState } from "react";
import { heroAvifSrcSet } from "@/cms/media/hero-variants";

type ImageWithFallbackProps = {
  src?: string;
  alt: string;
  className: string;
  imageClassName?: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
  priority?: boolean;
  preload?: boolean;
  sizes?: string;
  fetchPriority?: "high";
  responsive?: boolean;
};

export function ImageWithFallback({
  src,
  alt,
  className,
  imageClassName = "object-cover",
  fallbackLabel,
  fallbackClassName = "from-navy-soft via-slate-800 to-ink text-white",
  priority = false,
  preload = false,
  sizes = "100vw",
  fetchPriority,
  responsive = false,
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [useOriginal, setUseOriginal] = useState(false);
  const eager = priority || preload || fetchPriority === "high";
  const heroSources = src && !useOriginal && (eager || responsive)
    ? heroAvifSrcSet(src) : undefined;
  const shouldShowImage = Boolean(src) && !hasError;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        aria-hidden="true"
        className={`image-skeleton absolute inset-0 transition-opacity duration-500 ${
          isLoaded || !shouldShowImage || preload || priority || fetchPriority === "high" ? "opacity-0" : "opacity-100"
        }`}
      />

      {shouldShowImage ? heroSources ? (
        <picture>
          <source type="image/avif" srcSet={heroSources} sizes={sizes} />
          <Image src={src as string} alt={alt} fill unoptimized
            loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
            className={imageClassName} onLoad={() => setIsLoaded(true)} onError={() => setUseOriginal(true)} />
        </picture>
      ) : (
        <Image
          src={src as string}
          unoptimized={src?.startsWith("/admin/media/file/") || src?.startsWith("/cms-media/")}
          alt={alt}
          fill
          preload={fetchPriority ? false : preload || priority}
          fetchPriority={fetchPriority}
          loading={fetchPriority ? "eager" : undefined}
          sizes={sizes}
          decoding="async"
          className={imageClassName}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br p-6 text-center text-lg font-black ${fallbackClassName}`}
        >
          {fallbackLabel || alt}
        </div>
      )}
    </div>
  );
}
