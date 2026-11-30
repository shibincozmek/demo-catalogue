import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Moving event collage card (React + Tailwind CSS)
 * Photos drift from right to left. Columns grow as they reach the centre
 * and shrink toward the left and right edges, like a lens.
 *
 * <EventCollage images={["/img/event-1.jpg", "/img/event-2.jpg", ...]} />
 * Use 8 to 16 different photos. Hover pauses the movement.
 */
const PATTERNS = [
  [.42, .58],
  [.24, .24, .26, .26],
  [.34, .33, .33],
  [.28, .24, .24, .24],
  [.5, .5],
  [.22, .26, .26, .26],
  [.4, .6],
  [.2, .2, .2, .2, .2],
  [.3, .4, .3],
  [.55, .45],
];
const MIN = 0.38, P = 1.6, GAP = 10;
const FALLBACK = ["#d9822b,#7a2a1c", "#2e7d4f,#0f3d2a", "#7b3fe4,#1d1147", "#e5484d,#4a1230", "#2d6cdf,#10244f", "#f2b84b,#c2257a"];
const sAt = (t, V) => Math.max(MIN, 1 - Math.pow(Math.min(t / V, 1.2), P) * (1 - MIN));

export default function EventCollage({ images = [], speed = 22 }) {
  const box = useRef(null);
  const cols = useRef([]);
  const paused = useRef(false);
  const [w, setW] = useState(1000);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const H0 = Math.max(280, Math.min(520, w * 0.49));
  const W0 = H0 * 0.62;
  const pitch = W0 + GAP;
  const V = w / 2 / (1 - (1 - MIN) / (P + 1));
  const N = Math.ceil((2 * V) / pitch) + 3;
  const total = N * pitch;

  const columns = useMemo(
    () =>
      Array.from({ length: N }, (_, i) =>
        PATTERNS[i % PATTERNS.length].map((weight, j) => {
          const k = i * 3 + j * 2 + i;
          const src = images.length ? images[k % images.length] : null;
          return { weight, src, fb: FALLBACK[k % FALLBACK.length].split(",") };
        })
      ),
    [N, images]
  );

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let off = 0, last = performance.now(), raf;
    const frame = (now) => {
      const dt = Math.min(now - last, 50);
      last = now;
      if (!paused.current && !reduce) off += (speed * dt) / 1000;
      cols.current.forEach((el, i) => {
        if (!el) return;
        let v = (((i * pitch - off) % total) + total) % total;
        if (v > total / 2) v -= total;
        const a = Math.abs(v), n = 14;
        let x = 0;
        for (let k = 0; k < n; k++) x += (sAt((a * (k + 0.5)) / n, V) * a) / n;
        x *= Math.sign(v);
        const s = sAt(a, V);
        const fade = Math.max(0, Math.min(1, (V * 1.1 - a) / (V * 0.2)));
        el.style.transform = `translate(${w / 2 + x - W0 / 2}px, ${-H0 / 2 + Math.sin(i * 1.7) * 10 * s}px) scale(${s})`;
        el.style.opacity = fade;
        el.style.zIndex = Math.round(s * 100);
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [w, speed, pitch, total, V, W0, H0]);

  return (
    <section>
      <div
        ref={box}
        onMouseEnter={() => (paused.current = true)}
        onMouseLeave={() => (paused.current = false)}
        className="relative overflow-hidden"
        style={{ height: H0 + 48 }}
      >
        {columns.map((items, i) => (
          <div
            key={i}
            ref={(el) => (cols.current[i] = el)}
            className="absolute left-0 top-1/2 flex flex-col will-change-transform"
            style={{ width: W0, height: H0, gap: 6 }}
          >
            {items.map((it, j) => (
              <div
                key={j}
                className="min-h-0 rounded-sm bg-cover bg-center shadow-md"
                style={{
                  flex: it.weight,
                  backgroundImage: it.src ? `url(${it.src})` : `linear-gradient(135deg, ${it.fb[0]}, ${it.fb[1]})`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}