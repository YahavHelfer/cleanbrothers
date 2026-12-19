"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./HeroFilm.module.css";

export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const video = ref.current!;
    const mobile = window.matchMedia("(max-width: 767px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function loadFilm() {
      const base = mobile.matches ? "/videos/cb-home-mobile" : "/videos/cb-home-desktop";
      video.muted = true;
      video.poster = base + ".webp";
      video.autoplay = !reduced.matches;
      video.src = base + ".mp4";
      if (video.autoplay) void video.play().catch(() => {});
    }
    loadFilm();
    mobile.addEventListener("change", loadFilm);
    reduced.addEventListener("change", loadFilm);
    return () => {
      mobile.removeEventListener("change", loadFilm);
      reduced.removeEventListener("change", loadFilm);
    };
  }, []);
  return (
    <div className={styles.film}>
      <video ref={ref} aria-hidden="true" muted loop playsInline preload="none"
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEmptied={() => setPlaying(false)} />
      <button type="button" aria-label={playing ? "השהיית סרטון הרקע" : "הפעלת סרטון הרקע"}
        onClick={() => {
          const video = ref.current!;
          if (video.paused) void video.play().catch(() => {});
          else video.pause();
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          <path d={playing ? "M5 3h5v18H5zM14 3h5v18h-5z" : "M5 3v18l16-9z"} />
        </svg>
      </button>
    </div>
  );
}
