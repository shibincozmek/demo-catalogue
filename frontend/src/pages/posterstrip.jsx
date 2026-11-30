/**
 * College poster strip (React + Tailwind CSS)
 * Posters sit side by side and slide from left to right in a loop.
 * The posters at both edges are cut off, so it feels endless. Hover pauses it.
 *
 * <PosterStrip posters={[
 *   { src: "/posters/annual-fest.jpg", alt: "Annual fest 2026", href: "#" },
 *   { src: "/posters/arts-week.jpg",   alt: "Arts week" },
 * ]} />
 *
 * Posters should be portrait (3:4). Use 5 to 12 posters.
 * With no posters given, designed placeholders are shown.
 */
const PLACEHOLDERS = [
  { bg: "#14b8d6", fg: "#06202a", title: "Annual Fest", sub: "2026" },
  { bg: "#111111", fg: "#ffffff", title: "Arts Week", sub: "Live" },
  { bg: "#f9a8d4", fg: "#831843", title: "Cultural Night", sub: "Dance and Music" },
  { bg: "#16a34a", fg: "#f0fdf4", title: "Sports Meet", sub: "Inter-college" },
  { bg: "#f2b84b", fg: "#2b1a00", title: "Onam Day", sub: "Celebration" },
  { bg: "#6d28d9", fg: "#ffffff", title: "Tech Fest", sub: "Hackathon" },
];

function Placeholder({ d, college }) {
  return (
    <div className="flex h-full w-full flex-col justify-between overflow-hidden p-4" style={{ background: d.bg, color: d.fg }}>
      <span className="text-[10px] font-bold uppercase tracking-[.3em]">{d.sub}</span>
      <div className="font-black uppercase leading-[.8] tracking-tighter text-[clamp(2rem,4.2vw,3.4rem)]">
        {[1, 0.55, 0.25].map((o) => (
          <div key={o} style={{ opacity: o }}>{d.title}</div>
        ))}
      </div>
      <span className="text-xs font-semibold uppercase tracking-widest">{college}</span>
    </div>
  );
}

export default function PosterStrip({ posters = [], seconds = 45, college = "Your College" }) {
  const list = posters.length ? posters : PLACEHOLDERS;
  const group = (suffix, hidden) => (
    <div className="flex shrink-0 gap-2 pr-2" aria-hidden={hidden}>
      {list.map((p, i) => {
        const card = (
          <div className="aspect-[3/4] h-[250px] shrink-0 overflow-hidden bg-slate-200 sm:h-[340px]">
            {p.src ? <img src={p.src} alt={p.alt || ""} loading="lazy" className="h-full w-full object-cover" /> : <Placeholder d={p} college={college} />}
          </div>
        );
        return p.href ? (
          <a key={suffix + i} href={p.href} tabIndex={hidden ? -1 : 0} className="block transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{card}</a>
        ) : (
          <div key={suffix + i}>{card}</div>
        );
      })}
    </div>
  );

  return (
    <section className="group w-full overflow-hidden bg-white py-6" aria-label="College posters">
      <style>{`
        @keyframes posterRight { from { transform: translateX(-50%); } to { transform: translateX(0); } }
        @media (prefers-reduced-motion: reduce) { .poster-track { animation: none !important; } }
      `}</style>
      <div
        className="poster-track flex w-max group-hover:[animation-play-state:paused]"
        style={{ animation: `posterRight ${seconds}s linear infinite` }}
      >
        {group("a", false)}
        {group("b", true)}
      </div>
    </section>
  );
}