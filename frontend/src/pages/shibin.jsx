import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * EventCollage – matches the reference layout.
 *
 * Mosaic = 6 columns x 6 rows (gap 5px). Row 1-2 is the tall top band.
 *
 *   | stage (c1-2,r1-2)   | work (c3) | audience (c4-5) | rangoli (c6) |  rows 1-2
 *   | football (c1-2,r3)  | basketball (c3-4, r3-4) | conclave (c5-6, r3-5) |
 *   | dance-tall (c1,r4-6)| dance (c2,r4-5) | football-action (c3-4,r5-6) |
 *   |                     | table (c2,r6)   |                 | rangoli (c5-6,r6) |
 *
 * Replace each `src` with your own images.
 * Needs: react, tailwindcss v3+, lucide-react.
 */

const ITEMS = [
  { id: 1,  area: "col-[1/3] row-[1/3]", src: "https://picsum.photos/seed/stage-dance/900/1200",   title: "Classical & Fusion Dance",  meta: "Arts · Main Auditorium · Held · Feb 2026" },
  { id: 2,  area: "col-[3/4] row-[1/3]", src: "https://picsum.photos/seed/workshop/600/900",       title: "Design Workshop",           meta: "Tech · Lab 2 · Held · Jan 2026" },
  { id: 3,  area: "col-[4/6] row-[1/3]", src: "https://picsum.photos/seed/lecture-hall/900/700",   title: "Guest Lecture Series",      meta: "Academic · Seminar Hall · Held · Jan 2026" },
  { id: 4,  area: "col-[6/7] row-[1/3]", src: "https://picsum.photos/seed/rangoli-1/600/900",      title: "Rangoli Competition",       meta: "Culture · Quadrangle · Held · Feb 2026" },
  { id: 5,  area: "col-[1/3] row-[3/4]", src: "https://picsum.photos/seed/football-field/800/400", title: "Inter-Department Football", meta: "Sports · Main Ground · Held · Dec 2025" },
  { id: 6,  area: "col-[3/5] row-[3/5]", src: "https://picsum.photos/seed/basketball/800/800",     title: "Basketball Finals",         meta: "Sports · Outdoor Court · Held · Dec 2025" },
  { id: 7,  area: "col-[5/7] row-[3/6]", src: "https://picsum.photos/seed/conclave/800/1000",      title: "Student Conclave",          meta: "Leadership · Conference Hall · Held · Nov 2025" },
  { id: 8,  area: "col-[1/2] row-[4/7]", src: "https://picsum.photos/seed/dance-tall/600/1100",    title: "Folk Dance Troupe",         meta: "Arts · Open Stage · Held · Feb 2026" },
  { id: 9,  area: "col-[2/3] row-[4/6]", src: "https://picsum.photos/seed/dance-duo/600/900",      title: "Duet Performance",          meta: "Arts · Main Auditorium · Held · Feb 2026" },
  { id: 10, area: "col-[2/3] row-[6/7]", src: "https://picsum.photos/seed/group-table/600/450",    title: "Hackathon Table",           meta: "Tech · Lab 1 · Held · Jan 2026" },
  { id: 11, area: "col-[3/5] row-[5/7]", src: "https://picsum.photos/seed/football-action/800/600",title: "Football Semi-Final",       meta: "Sports · Main Ground · Held · Dec 2025" },
  { id: 12, area: "col-[5/7] row-[6/7]", src: "https://picsum.photos/seed/rangoli-2/700/350",      title: "Festival of Colours",       meta: "Culture · Quadrangle · Held · Feb 2026" },
];

export default function EventCollage() {
  const [index, setIndex] = useState(0);
  const active = ITEMS[index];
  const go = (d) => setIndex((i) => (i + d + ITEMS.length) % ITEMS.length);

  return (
    <section
      className="mx-auto w-full max-w-4xl rounded-2xl bg-gradient-to-br from-[#eef3fb] to-[#e4ecf9] pb-[18px] pl-2 pr-3 pt-[15px]"
      style={{ containerType: "inline-size" }}
    >
      {/* 380 : 10 : 205 — same proportions as the reference */}
      <div className="flex items-stretch gap-[10px]">
        {/* ---------- Mosaic ---------- */}
        <div className="grid aspect-[380/315] flex-[380] grid-cols-6 grid-rows-6 gap-[5px]">
          {ITEMS.map((item, i) => {
            const isActive = i === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show ${item.title}`}
                aria-pressed={isActive}
                className={`${item.area} group relative min-h-0 min-w-0 overflow-hidden rounded-md bg-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive ? "ring-2 ring-sky-300 ring-offset-1 ring-offset-white" : ""
                }`}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </button>
            );
          })}
        </div>

        {/* ---------- Featured card ---------- */}
        <article className="relative flex-[205] overflow-hidden rounded-[14px] bg-slate-900 shadow-[0_8px_24px_-8px_rgba(30,58,138,0.35)]">
          <img
            key={active.id}
            src={active.src}
            alt={active.title}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/10" />

          <div className="absolute right-[6%] top-[2.5%] flex gap-[6px]">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous"
              className="grid h-5 w-5 place-items-center rounded-full bg-black/35 text-white ring-1 ring-white/50 backdrop-blur-sm transition hover:bg-black/55 sm:h-6 sm:w-6"
            >
              <ChevronLeft size={12} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next"
              className="grid h-5 w-5 place-items-center rounded-full bg-black/35 text-white ring-1 ring-white/50 backdrop-blur-sm transition hover:bg-black/55 sm:h-6 sm:w-6"
            >
              <ChevronRight size={12} />
            </button>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-[4%] pb-[4%]">
            <h3
              className="font-serif font-semibold leading-tight text-white"
              style={{ fontSize: "clamp(12px, 2.7cqw, 24px)" }}
            >
              {active.title}
            </h3>
            <p
              className="mt-[2px] text-white/80"
              style={{ fontSize: "clamp(7px, 1.15cqw, 11px)" }}
            >
              {active.meta}
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}