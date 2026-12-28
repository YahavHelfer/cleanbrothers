"use client";

import Image from "next/image";
import { apartmentComparisonSizes } from "@/lib/service-images";
import { useEffect, useRef, useState } from "react";
import styles from "./ApartmentReveal.module.css";

const headings = {
  after_renovation: "מאבק בנייה לדירה מוכנה לכניסה",
  before_occupancy: "כך נראית הדירה לפני ואחרי ניקיון לקראת המעבר",
  contractor_apartment: "מדירה שנמסרה מהקבלן לדירה מוכנה לכניסה",
};

export function ApartmentReveal({ service }: { service: keyof typeof headings }) {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [manual, setManual] = useState<number | null>(null);

  useEffect(() => {
    const section = root.current!;
    const card = panel.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function render() {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(section).paddingTop);
      const range = rect.height - card.offsetHeight - padding * 2;
      const offset = parseFloat(getComputedStyle(card).top);
      const fraction = motion.matches || range < 1 || !Number.isFinite(offset)
        ? 0
        : Math.min(1, Math.max(0, (offset - rect.top - padding) / range));
      card.style.setProperty("--reveal", (fraction * 100) + "%");
    }

    function update() {
      if (!frame) frame = requestAnimationFrame(render);
    }

    function scroll() {
      if (!motion.matches && section.offsetHeight > card.offsetHeight + 80) setManual(null);
      update();
    }

    const observer = new ResizeObserver(update);
    observer.observe(card);
    render();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", update);
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return (
    <section ref={root} id="apartment-cleaning-map" className={styles.scene} aria-labelledby="reveal-heading">
      <div ref={panel} className={styles.panel}>
        <div className={styles.copy}>
          <h2 id="reveal-heading">{headings[service]}</h2>
          <p className={styles.hint}>גללו כדי לראות איך הרצפה והחלונות מתנקים.</p>
        </div>
        <figure className={styles.photo}>
          <div className={styles.frame}>
            <Image loading="lazy" sizes={apartmentComparisonSizes} width={1024} height={768} src="/images/before-after/apartment-ai-before.webp" alt="אבק בנייה, שאריות צבע ועקבות על הרצפה מול חלונות מאובקים" />
            <Image loading="lazy" sizes={apartmentComparisonSizes} width={1024} height={768} src="/images/before-after/apartment-ai-after.webp" alt="אותה דירה עם חלונות צלולים ורצפה נקייה" className={styles.clean}
              style={manual === null ? undefined : { clipPath: manual === 1 ? "inset(0)" : "inset(100% 0 0)" }} />
          </div>
          <figcaption>הדמיה להמחשה בלבד</figcaption>
        </figure>
        <div className={styles.actions}>
          <div role="group" aria-label="השוואת הדירה לפני ואחרי הניקוי" className={styles.switches}>
            <button type="button" aria-pressed={manual === 0} onClick={() => setManual(0)}>לפני הניקוי</button>
            <button type="button" aria-pressed={manual === 1} onClick={() => setManual(1)}>אחרי הניקוי</button>
          </div>
          <a className="btn-whatsapp inline-flex" href="#property-calculator-title">קבלו הערכת מחיר לדירה שלכם</a>
        </div>
      </div>
    </section>
  );
}
