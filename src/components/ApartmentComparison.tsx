"use client";

import { useState } from "react";
import { BeforeAfterCard } from "./BeforeAfterCard";

const scenes = [
  { id: "apartment", label: "הדירה", title: "ניקיון הדירה", before: "אבק בנייה ועקבות על הרצפה", after: "ריצוף נקי וחלונות צלולים" },
  { id: "tracks", label: "מסילות חלונות", title: "ניקוי מסילות החלון", before: "אבק ושברי טיח בתוך מסילות החלון", after: "מסילות אלומיניום נקיות" },
  { id: "shower", label: "מקלחון", title: "ניקוי זכוכית המקלחון", before: "סימני אבנית וכתמי מים על זכוכית המקלחון", after: "זכוכית מקלחון שקופה ונקייה" },
  { id: "floor", label: "צבע ורובה", title: "הסרת שאריות צבע ורובה מהרצפה", before: "טיפות צבע ושאריות רובה על האריחים אחרי שיפוץ", after: "אריחים נקיים עם מישקים שלמים" },
] as const;

export function ApartmentComparison() {
  const [scene, select] = useState<(typeof scenes)[number]>(scenes[0]);
  return (
    <section id="apartment-comparison" aria-label="הדמיות ניקיון דירה לפני ואחרי" className="mx-auto max-w-3xl scroll-mt-28 px-4 py-8" dir="rtl">
      <h2 className="text-2xl font-black sm:text-3xl">ניקיון הדירה לפני ואחרי</h2>
      <p className="mt-2 text-sm leading-6 theme-muted">בחרו אזור וגררו את המחוון להשוואה. התמונות נוצרו בבינה מלאכותית להמחשה בלבד.</p>
      <div role="group" aria-label="בחירת אזור להשוואה" className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {scenes.map(item => (
          <button key={item.id} type="button" aria-pressed={item.id === scene.id}
            onClick={() => select(item)}
            className={`min-h-12 rounded-xl border px-2 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${item.id === scene.id ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-navy hover:border-teal-600"}`}>
            {item.label}
          </button>
        ))}
      </div>
      <BeforeAfterCard key={scene.id} simulation variant="gallery"
        title={scene.title} description={scene.id === "floor" ? "לפני הסרת שאריות צבע ורובה בודקים את סוג האריח ואת התאמת חומר הניקוי." : scene.before + " · " + scene.after}
        beforeImage={`/images/before-after/${scene.id}-ai-before.webp`}
        afterImage={`/images/before-after/${scene.id}-ai-after.webp`}
        beforeAlt={`הדמיית AI לפני הניקיון – ${scene.before}`}
        afterAlt={`הדמיית AI אחרי הניקיון – ${scene.after}`} />
    </section>
  );
}
