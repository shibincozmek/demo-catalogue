import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Event collage card (React + Tailwind + lucide-react)
 *
 * Left: a fixed nested-masonry mosaic. The tiles stand still; the PHOTOS
 * inside each tile slide from right to left, each tile on its own rhythm.
 * Right: a featured event card whose photo also slides in from the right,
 * with prev / next buttons. Hover or focus pauses everything.
 *
 * <EventCollage
 *   events={[
 *     {
 *       src: "/img/josh-dance.jpg",
 *       title: "Classical & Fusion Dance",
 *       category: "Arts",
 *       venue: "Vijaya Auditorium",
 *       status: "Held",
 *       date: "Feb 2026",
 *     },
 *     "/img/just-a-url.jpg", // plain strings still work
 *   ]}
 * />
 * `images` is accepted as an alias of `events`. Use 8 to 16 different photos.
 * `interval` (ms) is how long a photo stays before sliding to the next one.
 */

const GAP = 8;
const K = 3; // photos per tile (a copy of the first is added so the loop is seamless)
const EMPTY = [];

/**
 * One block = 6 columns x 12 rows. Each tile is [colFrom, colTo, rowFrom, rowTo],
 * 1-based and inclusive.
 */
const BLOCK = [
  [1, 2, 1, 4], // large landscape, top left
  [1, 2, 5, 6], // wide strip
  [1, 1, 7, 12], // tall
  [2, 2, 7, 10],
  [2, 2, 11, 12],
  [3, 3, 1, 4],
  [3, 4, 5, 8], // wide
  [3, 4, 9, 12], // wide
  [4, 5, 1, 4], // wide
  [6, 6, 1, 4],
  [5, 6, 5, 8], // wide
  [5, 6, 9, 10],
  [5, 6, 11, 12],
];

const FALLBACK = [
  "#d9822b,#7a2a1c",
  "#2e7d4f,#0f3d2a",
  "#7b3fe4,#1d1147",
  "#e5484d,#4a1230",
  "#2d6cdf,#10244f",
  "#f2b84b,#c2257a",
];

// Track is 400% wide (4 slots). Hold on each photo, then glide one slot left.
// The 4th slot is a copy of the 1st, so the jump back to 0 is invisible.
const CSS = `
@keyframes ec-slide {
  0%, 27%        { transform: translateX(0); }
  33.33%, 60.33% { transform: translateX(-25%); }
  66.66%, 93.66% { transform: translateX(-50%); }
  100%           { transform: translateX(-75%); }
}
@keyframes ec-in  { from { transform: translateX(100%); }  to { transform: none; } }
@keyframes ec-out { from { transform: none; } to { transform: translateX(-100%); } }
@keyframes ec-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.ec-slide { animation: ec-slide 15s cubic-bezier(.65,0,.35,1) infinite; }
.ec-in    { animation: ec-in .7s cubic-bezier(.65,0,.35,1) both; }
.ec-out   { animation: ec-out .7s cubic-bezier(.65,0,.35,1) both; }
.ec-rise  { animation: ec-rise .5s .25s ease-out both; }
.ec-card:hover .ec-slide, .ec-card:focus-within .ec-slide { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .ec-slide, .ec-in, .ec-out, .ec-rise { animation: none; }
}
`;

const normalize = (e) => (typeof e === "string" ? { src: e } : e);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

const gradient = (it, i) => {
  const [a, b] = it.fb ?? FALLBACK[i % FALLBACK.length].split(",");
  return `linear-gradient(135deg, ${a}, ${b})`;
};

function Media({ it, idx, className = "", onAnimationEnd }) {
  return it.src ? (
    <img
      src={it.src}
      alt={it.title || ""}
      draggable={false}
      onAnimationEnd={onAnimationEnd}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  ) : (
    <div
      onAnimationEnd={onAnimationEnd}
      className={`absolute inset-0 ${className}`}
      style={{ backgroundImage: gradient(it, idx) }}
    />
  );
}

export default function EventCollage({ events = EMPTY, images = EMPTY, interval = 5000 }) {
  const source = events.length ? events : images;
  const items = useMemo(
    () =>
      source.length
        ? source.map(normalize)
        : FALLBACK.map((c, i) => ({ fb: c.split(","), title: `Event ${i + 1}` })),
    [source]
  );
  const n = items.length;

  // Which photos each tile cycles through. The stride shares no factor with the photo
  // count, so every photo is used and neighbours rarely match.
  const tiles = useMemo(() => {
    let stride = 5;
    while (n > 1 && gcd(stride, n) !== 1) stride++;
    return BLOCK.map((_, t) => {
      const slides = Array.from({ length: K }, (_, j) => (((t * K + j) * stride) % n));
      return [...slides, slides[0]];
    });
  }, [n]);

  // { cur, prev }: prev is only set while the old featured photo slides out
  const [s, setS] = useState({ cur: 0, prev: null });
  const paused = useRef(false);

  const go = (d) => {
    if (n < 2) return;
    setS((x) => ({ cur: (x.cur + d + n) % n, prev: x.cur }));
  };

  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!paused.current) setS((x) => ({ cur: (x.cur + 1) % n, prev: x.cur }));
    }, interval);
    return () => clearInterval(id);
  }, [n, interval]);

  const cur = items[s.cur];
  const meta = [cur.category, cur.venue, cur.status, cur.date].filter(Boolean).join(" · ");

  return (
    <section aria-label="Event highlights">
      <style>{CSS}</style>
      <div
        className="ec-card"
        onPointerEnter={() => (paused.current = true)}
        onPointerLeave={() => (paused.current = false)}
        onFocusCapture={() => (paused.current = true)}
        onBlurCapture={() => (paused.current = false)}
      >
        <div className="flex flex-col gap-3 md:flex-row">
          {/* Fixed mosaic: tiles stand still, photos slide right to left inside them */}
          <div
            aria-hidden="true"
            className="grid h-[280px] min-w-0 flex-1 sm:h-[380px] md:h-[520px] lg:h-[640px]"
            style={{
              gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
              gridTemplateRows: "repeat(12, minmax(0, 1fr))",
              gap: GAP,
            }}
          >
            {BLOCK.map(([c0, c1, r0, r1], t) => {
              const dur = K * (interval / 1000) * (0.85 + ((t * 37) % 41) / 100);
              const delay = ((t * 53) % 100) / 100 * dur;
              return (
                <div
                  key={t}
                  className="relative min-h-0 min-w-0 overflow-hidden rounded-lg bg-slate-200"
                  style={{ gridColumn: `${c0} / ${c1 + 1}`, gridRow: `${r0} / ${r1 + 1}` }}
                >
                  <div
                    className="ec-slide flex h-full w-[400%] will-change-transform"
                    style={{ animationDuration: `${dur}s`, animationDelay: `${-delay}s` }}
                  >
                    {tiles[t].map((idx, j) => {
                      const it = items[idx];
                      return it.src ? (
                        <img
                          key={j}
                          src={it.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="h-full w-1/4 shrink-0 object-cover"
                        />
                      ) : (
                        <div
                          key={j}
                          className="h-full w-1/4 shrink-0"
                          style={{ backgroundImage: gradient(it, idx) }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Featured event: the new photo slides in from the right */}
          <figure className="relative m-0 h-[440px] w-full shrink-0 overflow-hidden rounded-xl bg-slate-200 md:h-[520px] md:w-[36%] lg:h-[640px]">
            {s.prev !== null && (
              <Media key={`p-${s.prev}`} it={items[s.prev]} idx={s.prev} className="ec-out" />
            )}
            <Media
              key={`c-${s.cur}`}
              it={cur}
              idx={s.cur}
              className={s.prev !== null ? "ec-in" : ""}
              onAnimationEnd={() => setS((x) => ({ ...x, prev: null }))}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

            <div className="absolute right-4 top-4 flex gap-2">
              {[
                { d: -1, label: "Previous event", Icon: ChevronLeft },
                { d: 1, label: "Next event", Icon: ChevronRight },
              ].map(({ d, label, Icon }) => (
                <button
                  key={d}
                  type="button"
                  aria-label={label}
                  onClick={() => go(d)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-black/65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
                </button>
              ))}
            </div>

            <figcaption
              key={s.cur}
              aria-live="polite"
              className={`absolute inset-x-0 bottom-0 p-5 text-white md:p-6 ${s.prev !== null ? "ec-rise" : ""}`}
            >
              {cur.title && (
                <h3 className="font-serif text-2xl font-bold leading-tight lg:text-3xl">{cur.title}</h3>
              )}
              {meta && <p className="mt-1.5 text-xs text-white/75 lg:text-sm">{meta}</p>}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}