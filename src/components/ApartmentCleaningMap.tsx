"use client";

import { useState } from "react";

const areas = [
  {
    name: "מסילות חלונות",
    position: { left: "29%", top: "35%" },
    description: "שואבים אבק בנייה מתוך המסילה ומטפלים בשאריות צבע בהתאם לסוג המסגרת ולמצבה.",
    photo: "/images/before-after/tracks-ai-before.webp",
    alt: "תקריב של מסילת חלון עם אבק ושאריות צבע",
    caption: "הדמיה להמחשה בלבד",
  },
  {
    name: "מטבח",
    position: { left: "73%", top: "28%" },
    description: "מנקים משטחי עבודה וחזיתות ומסירים אבק בנייה. כשפנים הארונות ריק, אפשר לנקות גם את המדפים והמגירות מבפנים.",
    photo: "/images/cleaning-map/map-kitchen.webp",
    alt: "ניגוב מדף בתוך ארון מטבח ריק",
    caption: "מתוך סרטון ההדגמה של Clean Brothers",
  },
  {
    name: "רצפה",
    position: { left: "43%", top: "70%" },
    description: "מטפלים בשאריות צבע ורובה לפי סוג הריצוף. בריצוף מתאים מקרצפים במכונה ושואבים את מי השטיפה.",
    photo: "/images/cleaning-map/map-floor.webp",
    alt: "מכונת קרצוף על רצפת דירה",
    caption: "קרצוף ושאיבה מתוך סרטון ההדגמה",
    video: "/videos/map-floor.mp4",
  },
  {
    name: "מקלחון",
    position: { left: "87%", top: "62%" },
    description: "מנקים את הזכוכית, המסילות והחיפויים. מתאימים את הטיפול בשאריות רובה ואבנית לכל משטח.",
    photo: "/images/before-after/shower-ai-before.webp",
    alt: "תקריב של זכוכית מקלחון לפני ניקוי",
    caption: "הדמיה להמחשה בלבד",
  },
];

export function ApartmentCleaningMap() {
  const [selected, setSelected] = useState(0);
  const area = areas[selected];

  return (
    <section id="apartment-cleaning-map" aria-labelledby="apartment-map-title" className="section-block scroll-mt-24 theme-section-soft">
      <div className="section-container">
        <h2 id="apartment-map-title" className="text-2xl font-black sm:text-4xl">מה מנקים בדירה אחרי שיפוץ?</h2>
        <p className="mb-5 mt-2 leading-7">בחרו אזור במפה כדי לראות איך אנחנו מנקים אותו.</p>
        <div className="grid items-start gap-5 lg:grid-cols-[1.55fr_1fr]">
          <div>
            <div role="group" aria-label="בחירת אזור בדירה" className="relative overflow-hidden rounded-3xl bg-slate-200">
              {/* Exact image geometry keeps the buttons aligned with the rooms. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/cleaning-map/map-apartment.webp" alt="איור חתך של דירה עם סלון, חלונות, מטבח ומקלחון" width={1100} height={733} loading="lazy" className="block h-auto w-full" />
              {areas.map((item, index) => (
                <button
                  key={item.name}
                  type="button"
                  style={item.position}
                  aria-label={item.name}
                  aria-pressed={selected === index}
                  aria-controls="apartment-map-detail"
                  onClick={() => setSelected(index)}
                  className={`absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-base font-black text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-950 ${selected === index ? "bg-teal-700" : "bg-slate-950"}`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm">הדמיה להמחשה בלבד</p>
            <div role="group" aria-label="רשימת האזורים בדירה" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {areas.map((item, index) => (
                <button key={item.name} type="button" aria-pressed={selected === index} aria-controls="apartment-map-detail"
                  onClick={() => setSelected(index)}
                  className={`min-h-11 rounded-xl border px-2 py-2 text-sm font-bold ${selected === index ? "border-teal-700 bg-teal-700 text-white" : "theme-card"}`}>
                  {index + 1}. {item.name}
                </button>
              ))}
            </div>
          </div>
          <div id="apartment-map-detail" className="theme-card overflow-hidden rounded-3xl border">
            <div className="aspect-video bg-slate-900">
              {area.video ? (
                <video key={area.name} controls muted playsInline preload="none" poster={area.photo} aria-label="הדגמת קרצוף ושאיבת הרצפה" className="h-full w-full object-contain">
                  <source src={area.video} type="video/mp4" />
                </video>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img key={area.name} src={area.photo} alt={area.alt} loading="lazy" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="p-5">
              <p className="mb-2 text-sm">{area.caption}</p>
              <div aria-live="polite">
                <h3 className="text-xl font-black">{area.name}</h3>
                <p className="mt-2 leading-7">{area.description}</p>
              </div>
            </div>
          </div>
        </div>
        <a href="#property-pricing" className="btn-whatsapp mt-6 inline-flex">קבלו הערכת מחיר לדירה שלכם</a>
      </div>
    </section>
  );
}
