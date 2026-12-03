import React from "react";

/**
 * AdmissionBanner
 * Usage: <AdmissionBanner onEnquire={() => navigate("/enquiry")} />
 * Needs Tailwind CSS. Fonts (Poppins + Bebas Neue) load via the @import below.
 */
import Img from "../assets/admission.png";

const GOLD = "#EBB43F";

function ArrowCircle() {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M10.5 16h10M16.5 11l5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AdmissionBanner({
  eyebrow = "",
  description,
  title = "Start Your Journey With Us",
  buttonLabel = "Enquire Now",
  onEnquire,
  href,
  image = Img,
}) {
  const label = eyebrow?.trim();
  const Tag = href ? "a" : "button";
  const tagProps = href ? { href } : { type: "button", onClick: onEnquire };

  return (
    <section
      aria-label="Admissions"
      className="font-poppins relative isolate w-full overflow-hidden text-white"
      style={{
        background:
          "linear-gradient(100deg, #071f1d 0%, #0a2b26 35%, #0d3a32 70%, #0f4a40 100%)",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Poppins:wght@400;500;600&display=swap');
        .font-poppins{font-family:'Poppins',system-ui,sans-serif}
        .font-bebas{font-family:'Bebas Neue','Oswald',Impact,sans-serif}
        @keyframes admBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
        @keyframes admGlow{0%,100%{box-shadow:0 0 0 0 rgba(235,180,63,.5)}50%{box-shadow:0 0 22px 4px rgba(235,180,63,.5)}}
        @keyframes admRing{0%{transform:scale(1);opacity:.65}100%{transform:scale(1.28,1.7);opacity:0}}
        .adm-btn{animation:admBeat 1.6s ease-in-out infinite,admGlow 1.6s ease-in-out infinite}
        .adm-ring{animation:admRing 1.6s cubic-bezier(0,0,.2,1) infinite}
        .adm-btn:hover,.adm-btn:focus-visible{animation-play-state:paused;transform:scale(1.07)}
        @media (prefers-reduced-motion:reduce){.adm-btn,.adm-ring{animation:none}.adm-ring{display:none}}
      `}</style>

      {/* light streaks */}
      <svg
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-60"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="streak" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#7fd4b4" stopOpacity="0" />
            <stop offset="0.6" stopColor="#7fd4b4" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#streak)" strokeWidth="1">
          <path d="M600 200 C760 150 880 60 1060 0" />
          <path d="M640 200 C800 160 920 70 1100 10" />
          <path d="M680 200 C840 170 960 90 1140 30" />
        </g>
      </svg>

      {/* left halftone dots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 hidden w-1/4 opacity-40 sm:block"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,.28) 1.2px, transparent 1.6px)",
          backgroundSize: "9px 9px",
          WebkitMaskImage: "linear-gradient(90deg,#000,transparent)",
          maskImage: "linear-gradient(90deg,#000,transparent)",
        }}
      />

      {/* one compact frame: text + photo stay together on wide screens */}
      <div className="relative mx-auto w-full max-w-[1280px]">
        {/* student photo (right) */}
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 -z-10 hidden h-full w-auto max-w-[46%] select-none object-cover object-right md:block"
          style={{
            WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 30%, #000 82%, transparent 100%)",
            maskImage: "linear-gradient(90deg, transparent 0%, #000 30%, #000 82%, transparent 100%)",
          }}
        />
  
  
      <div className="flex w-full flex-col items-start justify-center px-5 py-6 sm:px-8 md:min-h-[170px] md:py-6 md:pr-[42%] lg:px-[6%] lg:pr-[40%]">
        {label && (
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm"
            style={{ color: GOLD }}
          >
            {label}
          </p>
        )}
        <h2 className="font-bebas mt-1 text-[32px] uppercase leading-none tracking-wide sm:text-4xl md:text-[clamp(32px,3.6vw,56px)]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-[44ch] text-xs leading-snug text-white/85 sm:text-sm">
            {description}
          </p>
        )}

        <div className="relative mt-4 shrink-0">
          <span
            aria-hidden="true"
            className="adm-ring absolute inset-0 rounded-full"
            style={{ backgroundColor: GOLD }}
          />
          <Tag
            {...tagProps}
            className="adm-btn relative inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-[#0b1f1c] outline-none transition-transform focus-visible:ring-4 focus-visible:ring-white/70 sm:text-base md:px-6 md:py-2.5"
            style={{ backgroundColor: GOLD }}
          >
            {buttonLabel}
            <ArrowCircle />
          </Tag>
        </div>
      </div>
      </div>
    </section>
  );
}