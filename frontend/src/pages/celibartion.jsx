import { useCallback, useEffect, useRef, useState } from "react";

/**
 * CelebrationReel
 * Full-bleed college celebration photo in the background, with a 3D
 * "coverflow" of videos in front. The centre video plays; when it ends
 * the reel moves to the next one automatically.
 *
 * Usage:
 *   <CelebrationReel
 *     bgImage="/images/convocation.jpg"
 *     videos={[{ src: "/videos/a.mp4", title: "Convocation 2026", caption: "Class of 2026" }]}
 *   />
 *
 * Needs only React + Tailwind. No extra packages.
 */

const DEFAULT_VIDEOS = [
  {
    src: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    title: "Convocation day",
    caption: "Caps in the air",
  },
  {
    src: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    title: "Annual fest",
    caption: "Main stage, night one",
  },
  {
    src: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    title: "Sports meet",
    caption: "Relay finals",
  },
  {
    src: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    title: "Farewell",
    caption: "Last walk across campus",
  },
];

// How each slot (distance from the centre) is laid out.
const SLOT = {
  0: { x: 0, z: 0, rot: 0, scale: 1, opacity: 1 },
  1: { x: 62, z: -160, rot: 42, scale: 0.82, opacity: 0.85 },
  2: { x: 104, z: -320, rot: 52, scale: 0.66, opacity: 0.45 },
};

function circularOffset(index, active, total) {
  let diff = index - active;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export default function CelebrationReel({
  bgImage,
  videos = DEFAULT_VIDEOS,
  heading = "Moments from campus",
}) {
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const videoRefs = useRef([]);
  const total = videos.length;

  const goTo = useCallback(
    (i) => setActive(((i % total) + total) % total),
    [total]
  );
  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  // Play the centre video from the start, pause every other one.
  useEffect(() => {
    setProgress(0);
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === active) {
        v.currentTime = 0;
        v.muted = !soundOn;
        v.play().catch(() => {
          // Browser blocked autoplay: stay paused, user can click the card.
        });
      } else {
        v.pause();
        v.muted = true;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Toggle sound on the live video without restarting it.
  useEffect(() => {
    const v = videoRefs.current[active];
    if (v) v.muted = !soundOn;
  }, [soundOn, active]);

  // Arrow-key navigation.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const current = videos[active];

  return (
    <section
      className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-slate-950 py-16 text-white"
      aria-roledescription="carousel"
      aria-label={heading}
    >
      {/* Background photo */}
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage: bgImage
            ? `url(${bgImage})`
            : "radial-gradient(120% 90% at 50% 0%, #7c3aed 0%, #1e1b4b 55%, #020617 100%)",
        }}
      />
      {/* Scrim keeps the videos readable on any photo */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950/70 via-slate-950/45 to-slate-950/90 backdrop-blur-[2px]" />

      <h2 className="mb-10 px-6 text-center text-3xl font-semibold tracking-tight sm:text-5xl">
        {heading}
      </h2>

      {/* 3D stage */}
      <div
        className="relative w-full"
        style={{ perspective: "1500px", height: "clamp(220px, 34vw, 420px)" }}
      >
        <div
          className="relative mx-auto h-full"
          style={{
            width: "clamp(240px, 52vw, 640px)",
            transformStyle: "preserve-3d",
          }}
        >
          {videos.map((video, i) => {
            const offset = circularOffset(i, active, total);
            const dist = Math.abs(offset);
            const slot = SLOT[Math.min(dist, 2)];
            const dir = Math.sign(offset);
            const hidden = dist > 2;
            const isActive = offset === 0;

            return (
              <button
                key={video.src}
                type="button"
                onClick={() => (isActive ? setSoundOn((s) => !s) : goTo(i))}
                aria-label={
                  isActive
                    ? `${video.title}. Toggle sound`
                    : `Show ${video.title}`
                }
                aria-current={isActive}
                tabIndex={hidden ? -1 : 0}
                className="absolute inset-0 overflow-hidden rounded-3xl bg-black text-left outline-none ring-white/80 transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(.22,.8,.24,1)] focus-visible:ring-4 motion-reduce:transition-none"
                style={{
                  transform: `translateX(${dir * slot.x}%) translateZ(${slot.z}px) rotateY(${-dir * slot.rot}deg) scale(${slot.scale})`,
                  opacity: hidden ? 0 : slot.opacity,
                  pointerEvents: hidden ? "none" : "auto",
                  zIndex: 10 - dist,
                  filter: isActive ? "none" : "saturate(0.8) brightness(0.75)",
                  boxShadow: isActive
                    ? "0 40px 90px -20px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.18)"
                    : "0 20px 50px -20px rgba(0,0,0,.7)",
                }}
              >
                <video
                  ref={(el) => (videoRefs.current[i] = el)}
                  src={`${video.src}#t=0.1`}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                  onEnded={isActive ? next : undefined}
                  onTimeUpdate={
                    isActive
                      ? (e) => {
                          const { currentTime, duration } = e.currentTarget;
                          if (duration) setProgress(currentTime / duration);
                        }
                      : undefined
                  }
                />

                {/* Progress along the bottom edge of the live card */}
                {isActive && (
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
                    <div
                      className="h-full bg-amber-300"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                )}

                {/* Sound hint on the live card */}
                {isActive && (
                  <span className="absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-medium backdrop-blur">
                    {soundOn ? "Sound on" : "Tap for sound"}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Caption + controls */}
      <div className="mt-12 flex w-full max-w-xl flex-col items-center gap-5 px-6 text-center">
        <div aria-live="polite">
          <p className="text-xl font-medium">{current.title}</p>
          {current.caption && (
            <p className="mt-1 text-sm text-white/70">{current.caption}</p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={prev}
            className="rounded-full border border-white/30 px-4 py-2 text-sm transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Previous
          </button>

          <div className="flex items-center gap-2" role="tablist">
            {videos.map((v, i) => (
              <button
                key={v.src}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Go to ${v.title}`}
                onClick={() => goTo(i)}
                className={`h-2 rounded-full transition-all duration-500 ${
                  i === active ? "w-8 bg-amber-300" : "w-2 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            className="rounded-full border border-white/30 px-4 py-2 text-sm transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}