const titles = {
  ac: "ניקוי מזגן עילי בהדמיה",
  sofa: "ניקוי ספה בהזרקה ושאיבה בהדמיה",
};

export function ServiceAnimation({ service }: { service: keyof typeof titles }) {
  const media = `/videos/service-animation-${service}`;

  return (
    <section className="mx-auto my-8 w-full max-w-3xl px-4 sm:my-12" aria-labelledby="service-animation-title">
      <h2 id="service-animation-title" className="mb-3 text-2xl font-black">{titles[service]}</h2>
      <figure>
        <video
          className="aspect-video w-full rounded-2xl bg-black"
          width={1280}
          height={720}
          poster={`${media}.webp`}
          aria-labelledby="service-animation-title"
          controls
          muted
          playsInline
          preload="none"
        >
          <source src={`${media}.mp4`} type="video/mp4" />
          <a href={`${media}.mp4`}>פתיחת הסרטון</a>
        </video>
        <figcaption className="mt-2 text-sm">הדמיה להמחשה בלבד</figcaption>
      </figure>
    </section>
  );
}
