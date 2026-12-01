import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * College gallery collage (React + Tailwind + lucide-react)
 *
 * The left mosaic cycles through categorized photos. The featured card on
 * the right is reserved for videos and never falls back to a photo.
 *
 * <EventCollage
 *   images={[{ src: "/img/campus.jpg", category: "Campus" }]}
 *   videos={[{ videoUrl: "/media/campus.mp4", title: "Campus life" }]}
 * />
 * `events` remains an alias of `images`; `interval` controls photo rotation.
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

// Track is 400% wide (4 slots). The 4th slot copies the first for a seamless loop.
const CSS = `
@keyframes ec-slide {
  0%, 27%        { transform: translateX(0); }
  33.33%, 60.33% { transform: translateX(-25%); }
  66.66%, 93.66% { transform: translateX(-50%); }
  100%           { transform: translateX(-75%); }
}
.ec-slide { animation: ec-slide 15s cubic-bezier(.65,0,.35,1) infinite; }
.ec-card:hover .ec-slide, .ec-card:focus-within .ec-slide { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .ec-slide { animation: none; }
}
`;

const normalize = (e) => (typeof e === "string" ? { src: e } : e);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

const gradient = (it, i) => {
  const [a, b] = it.fb ?? FALLBACK[i % FALLBACK.length].split(",");
  return `linear-gradient(135deg, ${a}, ${b})`;
};

export default function EventCollage({
  events = EMPTY,
  images = EMPTY,
  videos = EMPTY,
  interval = 5000,
}) {
  const source = events.length ? events : images;
  const items = useMemo(
    () =>
      source.length
        ? source.map(normalize)
        : FALLBACK.map((c, i) => ({ fb: c.split(","), title: `Event ${i + 1}` })),
    [source]
  );
  const n = items.length;
  const featuredVideos = useMemo(
    () =>
      videos
        .map((video) => ({
          ...video,
          videoUrl: video.videoUrl || video.video_url || video.video || "",
          poster: video.poster || video.thumbnail || "",
        }))
        .filter((video) => video.videoUrl),
    [videos]
  );

  // The stride shares no factor with the photo count, so every photo is used.
  const tiles = useMemo(() => {
    let stride = 5;
    while (n > 1 && gcd(stride, n) !== 1) stride++;
    return BLOCK.map((_, t) => {
      const slides = Array.from({ length: K }, (_, j) => (((t * K + j) * stride) % n));
      return [...slides, slides[0]];
    });
  }, [n]);

  const [videoIndex, setVideoIndex] = useState(0);

  const go = (d) => {
    if (featuredVideos.length < 2) return;
    setVideoIndex(
      (index) =>
        (index + d + featuredVideos.length) % featuredVideos.length
    );
  };

  const activeVideo = featuredVideos.length
    ? featuredVideos[videoIndex % featuredVideos.length]
    : null;

  return (
    <section aria-label="College gallery highlights">
      <style>{CSS}</style>
      <div
        className="ec-card"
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

          {/* Featured card is reserved for videos; photos remain in the mosaic. */}
          <figure className="relative m-0 h-[440px] w-full shrink-0 overflow-hidden rounded-xl bg-slate-200 md:h-[520px] md:w-[36%] lg:h-[640px]">
            {activeVideo ? (
              <video
                key={activeVideo.id || activeVideo.videoUrl}
                src={activeVideo.videoUrl}
                poster={activeVideo.poster || undefined}
                controls
                autoPlay
                muted
                playsInline
                preload="metadata"
                className="absolute inset-0 h-full w-full bg-black object-contain"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900 px-6 text-center text-sm font-medium text-white/75">
                No videos are available for this category yet.
              </div>
            )}

            {activeVideo && (
              <>
                <div className="pointer-events-none absolute left-4 right-24 top-4 rounded-lg bg-black/55 px-3 py-2 text-white backdrop-blur-sm">
                  <p className="truncate text-sm font-semibold">
                    {activeVideo.title || "Campus video"}
                  </p>
                  {activeVideo.category && (
                    <p className="mt-0.5 truncate text-xs text-white/75">
                      {activeVideo.category}
                    </p>
                  )}
                </div>

                {featuredVideos.length > 1 && (
                  <div className="absolute right-4 top-4 flex gap-2">
                    {[
                      { d: -1, label: "Previous video", Icon: ChevronLeft },
                      { d: 1, label: "Next video", Icon: ChevronRight },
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
                )}
              </>
            )}
          </figure>
        </div>
      </div>
    </section>
  );
}