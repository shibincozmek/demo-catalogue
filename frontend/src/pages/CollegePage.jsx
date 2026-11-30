import React, { useEffect, useMemo, useRef, useState } from "react";

import { useParams, Link } from "react-router-dom";

import {
  GraduationCap,
  MapPin,
  ArrowRight,
  Building2,
  BookOpen,
  Image as ImageIcon,
  Play,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  ExternalLink,
  Phone,
  Mail,
  Globe,
  Menu,
  X,
} from "lucide-react";

import { collegeDemoData } from "../data/collegeData";

const API_BASE = "http://127.0.0.1:8000/api";

/* ------------------------------------------------------------------
   GALLERY CONFIGURATION
------------------------------------------------------------------ */

const HOLD_MS = 4000;
const TRANSITION_MS = 800;

const VIDEO_AUTOPLAY = true;

// A rotating three-column gallery grid.
const COLLAGE_ROWS = [
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
];

const TILE_COUNT = COLLAGE_ROWS.flat().length;

// Row height at each screen size
const ROW_HEIGHT = "h-[min(19vw,230px)]";
const SINGLE_HEIGHT = "h-[260px] sm:h-[420px]";

const COLLAGE_CSS = `
  .cg-in,
  .cg-out,
  .cg-pop {
    animation-fill-mode: both;
  }

  .cg-in {
    animation: cg-slide-in var(--cg-t, 800ms)
      cubic-bezier(0.65, 0, 0.35, 1) both;
  }

  .cg-out {
    animation: cg-slide-out var(--cg-t, 800ms)
      cubic-bezier(0.65, 0, 0.35, 1) both;
  }

  .cg-fade {
    animation: cg-fade 300ms ease-out both;
  }

  .cg-pop {
    animation: cg-pop 650ms
      cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes cg-slide-in {
    from { transform: translate3d(100%, 0, 0); }
    to { transform: translate3d(0, 0, 0); }
  }

  @keyframes cg-slide-out {
    from { transform: translate3d(0, 0, 0); }
    to { transform: translate3d(-100%, 0, 0); }
  }

  @keyframes cg-fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes cg-pop {
    from {
      opacity: 0;
      transform: translateY(18px) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`;

/* ------------------------------------------------------------------
   FONTS (display + brush accent). Falls back to Impact / cursive offline.
------------------------------------------------------------------ */

const FONT_CSS = `
  @import url("https://fonts.googleapis.com/css2?family=Anton&family=Permanent+Marker&display=swap");

  .font-display {
    font-family: "Anton", Impact, "Arial Narrow", sans-serif;
    letter-spacing: 0.01em;
  }

  .font-brush {
    font-family: "Permanent Marker", "Segoe Print", cursive;
  }
`;

/* ------------------------------------------------------------------
   API HELPERS
------------------------------------------------------------------ */

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.results)) return response.data.results;
  if (Array.isArray(response?.data?.data)) return response.data.data;

  return [];
};

const normalizeText = (value) => {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/-+/g, "-");
};

const isValidCategoryName = (name) => {
  const value = String(name ?? "").trim();

  return value.length > 0 && !/^\d+$/.test(value);
};

/* ------------------------------------------------------------------
   NORMALIZE API CATEGORY
------------------------------------------------------------------ */

const normalizeCategory = (category) => {
  if (!category || typeof category !== "object") {
    return null;
  }

  const name = String(category.name || category.category_name || "").trim();

  // Prevent numeric categories such as "2" and "3".
  if (!isValidCategoryName(name)) {
    return null;
  }

  const id = category.id ?? category.pk ?? category.category_id;

  const slug =
    category.slug || category.category_slug || normalizeText(name);

  return {
    id: id !== undefined && id !== null ? String(id) : "",
    name,
    slug: normalizeText(slug),
  };
};

/* ------------------------------------------------------------------
   GET CATEGORY INFORMATION FROM GALLERY ITEM
------------------------------------------------------------------ */

const getGalleryCategoryId = (item) => {
  const category = item?.category;

  const possibleId =
    item?.category_id ??
    item?.categoryId ??
    item?.category?.id ??
    item?.category?.pk ??
    item?.category_detail?.id ??
    item?.category_detail?.pk ??
    (typeof category === "number" ||
    (typeof category === "string" && /^\d+$/.test(category))
      ? category
      : null);

  return possibleId !== undefined && possibleId !== null
    ? String(possibleId)
    : "";
};

const getGalleryCategoryName = (item) => {
  const category = item?.category;

  return String(
    item?.category_name ||
      item?.category_detail?.name ||
      (category && typeof category === "object"
        ? category.name || category.category_name
        : "") ||
      (typeof category === "string" && !/^\d+$/.test(category)
        ? category
        : "") ||
      ""
  ).trim();
};

const getGalleryCategorySlug = (item) => {
  const category = item?.category;

  return normalizeText(
    item?.category_slug ||
      item?.category_detail?.slug ||
      (category && typeof category === "object" ? category.slug : "")
  );
};

/* ------------------------------------------------------------------
   NORMALIZE GALLERY IMAGE
------------------------------------------------------------------ */

const normalizeGalleryItem = (
  item,
  categoryMap = new Map(),
  categories = []
) => {
  const categoryId = getGalleryCategoryId(item);
  const categoryNameFromApi = getGalleryCategoryName(item);
  const categorySlugFromApi = getGalleryCategorySlug(item);

  // First match using the database ID.
  let matchedCategory = categoryId ? categoryMap.get(categoryId) : null;

  // Fallback to category name.
  if (!matchedCategory && categoryNameFromApi) {
    matchedCategory = categories.find(
      (category) =>
        normalizeText(category.name) === normalizeText(categoryNameFromApi) ||
        normalizeText(category.slug) === normalizeText(categoryNameFromApi)
    );
  }

  // Fallback to category slug.
  if (!matchedCategory && categorySlugFromApi) {
    matchedCategory = categories.find(
      (category) => category.slug === categorySlugFromApi
    );
  }

  const imageUrl = item?.image || item?.image_url || item?.imageUrl || "";

  return {
    id: item.id,
    image: imageUrl,

    // Only use a valid category from the backend.
    // Never display numeric category names.
    category: matchedCategory?.name || "",
    categoryId: categoryId,
    categorySlug: matchedCategory?.slug || "",

    // Keep the original title as internal metadata only.
    title: item?.title || "",

    // Description is the visible image caption.
    description: String(item?.description || "").trim(),
  };
};

/* ------------------------------------------------------------------
   NORMALIZE EVENT / VIDEO DATA
------------------------------------------------------------------ */

const normalizeEventItem = (item, index = 0) => {
  if (!item || typeof item !== "object") return null;

  const title = String(item.title || item.name || item.event_name || "").trim();
  const image =
    item.poster ||
    item.poster_image ||
    item.image ||
    item.image_url ||
    item.banner ||
    item.cover_image ||
    "";

  if (!title && !image) return null;

  return {
    id: item.id ?? index,
    title: title || "College Event",
    image,
    description: String(item.description || item.summary || "").trim(),
    date: item.date || item.event_date || item.start_date || "",
    endDate: item.end_date || item.endDate || "",
    time: item.time || item.event_time || "",
    location: item.location || item.venue || "",
    status: String(item.status || "").trim().toLowerCase(),
    href: item.slug ? `/events/${item.slug}` : item.url || "",
  };
};

const normalizeVideoItem = (item, index = 0) => {
  if (!item || typeof item !== "object") return null;

  const title = String(item.title || item.name || item.video_title || "").trim();
  const videoUrl =
    item.video_url ||
    item.video ||
    item.file ||
    item.media_url ||
    item.url ||
    "";
  const poster =
    item.poster ||
    item.thumbnail ||
    item.thumbnail_url ||
    item.cover_image ||
    item.image ||
    "";

  if (!videoUrl && !poster) return null;

  return {
    id: item.id ?? index,
    title: title || "Campus Highlights",
    videoUrl,
    poster,
    description: String(item.description || item.summary || "").trim(),
    duration: item.duration || "",
  };
};

const getEventList = (college) => {
  const raw = college?.events || college?.event_posts || college?.event_list || [];
  return getList(raw).map(normalizeEventItem).filter(Boolean);
};

const getVideoList = (college) => {
  const raw = college?.videos || college?.video_gallery || college?.video_list || [];
  return getList(raw).map(normalizeVideoItem).filter(Boolean);
};

const isPastEvent = (event) => {
  if (event.status === "past" || event.status === "ended" || event.status === "completed") {
    return true;
  }

  if (event.status === "upcoming" || event.status === "scheduled") {
    return false;
  }

  if (!event.date) return false;

  const parsed = new Date(event.endDate || event.date);
  return !Number.isNaN(parsed.getTime()) && parsed < new Date();
};

const formatEventDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

/* ------------------------------------------------------------------
   MERGE COLLEGE DATA
------------------------------------------------------------------ */

const mergeCollegeData = (demoData, realData, categoryMap, categories) => {
  const merged = {
    ...(demoData || {}),
    ...(realData || {}),
  };

  ["achievements", "courses", "gallery"].forEach((key) => {
    if (!Array.isArray(realData?.[key])) {
      merged[key] = demoData?.[key] || [];
    }
  });

  // Use the real API gallery, including an empty array.
  if (Array.isArray(realData?.gallery)) {
    merged.gallery = realData.gallery;
  }

  merged.gallery = (merged.gallery || [])
    .map((item) => normalizeGalleryItem(item, categoryMap, categories))
    .filter((item) => item.image);

  return merged;
};

/* ------------------------------------------------------------------
   FOOTER HELPERS
------------------------------------------------------------------ */

// Allows one backend field to hold several values separated by
// new lines, commas or "/" (e.g. multiple phone numbers or emails).
const splitValues = (value) =>
  String(value || "")
    .split(/[\n,/]+/)
    .map((v) => v.trim())
    .filter(Boolean);

const getFooterDetails = (college) => {
  const footer = college?.footer;

  return {
    address: footer?.full_address || "",
    phones: splitValues(footer?.contact_number),
    emails: splitValues(footer?.contact_email),
    website: footer?.website || "",

    instagram: footer?.instagram_url || "",
    facebook: footer?.facebook_url || "",
    twitter: footer?.twitter_url || "",
    linkedin: footer?.linkedin_url || "",
    youtube: footer?.youtube_url || "",
  };
};

/* ------------------------------------------------------------------
   BRAND ICONS (inline SVG - no dependency on lucide brand icons)
------------------------------------------------------------------ */

const iconProps = {
  viewBox: "0 0 24 24",
  width: 19,
  height: 19,
  fill: "currentColor",
  "aria-hidden": "true",
};

const FacebookIcon = () => (
  <svg {...iconProps}>
    <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21h3z" />
  </svg>
);

const YoutubeIcon = () => (
  <svg {...iconProps} width={21} height={21}>
    <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
  </svg>
);

const InstagramIcon = () => (
  <svg
    {...iconProps}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </svg>
);

const LinkedinIcon = () => (
  <svg {...iconProps}>
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3V9.5zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5z" />
  </svg>
);

const XIcon = () => (
  <svg {...iconProps} width={17} height={17}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

/* ------------------------------------------------------------------
   SOCIAL LINK
------------------------------------------------------------------ */

function SocialLink({ href, label, children }) {
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="w-11 h-11 flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-[#0f766e] hover:text-white hover:-translate-y-0.5 transition-all duration-300"
    >
      {children}
    </a>
  );
}

/* ------------------------------------------------------------------
   NAVBAR
   - Transparent-white at the top, frosted glass + shadow on scroll
   - Header and logo shrink slightly once the page is scrolled
   - Active link follows the section currently in view (scrollspy)
   - Mobile: hamburger with an animated dropdown panel
------------------------------------------------------------------ */

function Navbar({ college, links, ctaHref }) {
  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > 8
  );

  const [open, setOpen] = useState(false);

  const [activeId, setActiveId] = useState("home");

  const idsKey = links.map((link) => link.id).join(",");

  // Smooth scrolling for in-page anchors.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;

    root.style.scrollBehavior = "smooth";

    return () => {
      root.style.scrollBehavior = previous;
    };
  }, []);

  // Style change on scroll.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section that is currently in view.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    idsKey.split(",").forEach((id) => {
      const node = document.getElementById(id);

      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [idsKey]);

  // Close the mobile menu with Escape or when resizing to desktop.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-5 z-50 px-4">
      <div
        className={`max-w-7xl mx-auto border backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.12)] transition-all duration-300 ${
          scrolled || open
            ? "bg-white/95 border-slate-200"
            : "bg-white/85 border-white/80"
        } ${open ? "rounded-[2rem]" : "rounded-full"}`}
      >
        <div
          className={`px-4 sm:px-7 flex items-center justify-between gap-4 transition-all duration-300 ${
            scrolled ? "h-16" : "h-[76px]"
          }`}
        >
          {/* LOGO */}

          <a
            href="#home"
            aria-label={`${college.name} home`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            {college.logo ? (
              <span className="flex items-center rounded-xl bg-white px-2.5 py-1 shrink-0">
                <img
                  src={college.logo}
                  alt={college.name}
                  className={`w-auto max-w-[140px] sm:max-w-[160px] object-contain transition-all duration-300 ${
                    scrolled ? "h-7 sm:h-8" : "h-8 sm:h-10"
                  }`}
                />
              </span>
            ) : (
              <>
                <span className="w-11 h-11 rounded-xl bg-[#0f766e] text-white flex items-center justify-center shrink-0">
                  <GraduationCap size={24} />
                </span>

                <span className="font-display uppercase text-lg text-slate-900 truncate">
                  {college.name}
                </span>
              </>
            )}
          </a>

          {/* DESKTOP LINKS */}

          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7"
          >
            {links.map((link) => {
              const isActive = activeId === link.id;

              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative py-2 text-[10px] uppercase tracking-[0.18em] font-bold transition-all duration-200 ${
                    isActive
                      ? "text-slate-900 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#0f766e]"
                      : "text-slate-600 hover:text-[#0f766e]"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* ACTIONS */}

          <div className="flex items-center gap-3">
            <a
              href={ctaHref}
              className="group hidden sm:inline-flex items-center gap-2 bg-[#0f766e] text-white pl-5 pr-3 py-2.5 rounded-full text-[10px] uppercase tracking-wider font-bold hover:bg-[#115e59] transition-all duration-300"
            >
              Contact Us
              <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                <ArrowRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </span>
            </a>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="lg:hidden w-11 h-11 flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#0f766e] hover:text-[#0f766e] transition"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        <div
          id="mobile-menu"
          className={`lg:hidden grid transition-[grid-template-rows] duration-300 ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <nav
              aria-label="Mobile"
              className="px-5 pb-6 pt-2 flex flex-col gap-1"
            >
              {links.map((link) => {
                const isActive = activeId === link.id;

                return (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setOpen(false)}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-base font-semibold transition ${
                      isActive
                        ? "bg-teal-50 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {link.label}

                    <ArrowRight
                      size={17}
                      className={isActive ? "text-[#0f766e]" : "opacity-30"}
                    />
                  </a>
                );
              })}

              <a
                href={ctaHref}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className="mt-3 inline-flex items-center justify-center gap-2 bg-[#0f766e] text-white px-5 py-3.5 rounded-xl text-base font-semibold hover:bg-[#115e59] transition"
              >
                Contact Us
                <ArrowRight size={18} />
              </a>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------
   REDUCED MOTION
------------------------------------------------------------------ */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => setReduced(mq.matches);

    update();

    mq.addEventListener?.("change", update);

    return () => {
      mq.removeEventListener?.("change", update);
    };
  }, []);

  return reduced;
}

/* ------------------------------------------------------------------
   COLLAGE VISIBILITY
------------------------------------------------------------------ */

function useCollageActive(ref) {
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const node = ref.current;

    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);

        if (entry.isIntersecting) {
          setSeen(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const onChange = () => {
      setTabVisible(document.visibilityState === "visible");
    };

    document.addEventListener("visibilitychange", onChange);

    return () => {
      document.removeEventListener("visibilitychange", onChange);
    };
  }, []);

  return {
    seen,
    active: inView && tabVisible,
  };
}

/* ------------------------------------------------------------------
   COLLAGE TILE
------------------------------------------------------------------ */

function CollageTile({
  src,
  slot,
  grow,
  revealed,
  reduceMotion,
  transition,
  alt,
  description,
  category,
}) {
  const [layers, setLayers] = useState({
    cur: src,
    prev: null,
    tick: 0,
  });

  // Load and decode the next image first, then start the slide.
  // This removes the blank flash when the picture changes.
  useEffect(() => {
    let cancelled = false;

    const show = () => {
      if (cancelled) return;

      setLayers((current) =>
        current.cur === src
          ? current
          : {
              cur: src,
              prev: current.cur,
              tick: current.tick + 1,
            }
      );
    };

    const img = new Image();

    img.src = src;

    if (img.decode) {
      img.decode().then(show).catch(show);
    } else {
      img.onload = show;
      img.onerror = show;
    }

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <div
      className={`group relative h-full min-w-0 overflow-hidden border-2 border-slate-100 bg-slate-200 ${
        revealed && !reduceMotion ? "cg-pop" : ""
      }`}
      style={{
        flex: `${grow} 1 0%`,
        "--cg-t": `${transition}ms`,
        animationDelay: `${slot * 40}ms`,
        opacity: revealed || reduceMotion ? undefined : 0,
      }}
    >
      <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
        {layers.prev && (
          <img
            key={`prev-${layers.tick}`}
            src={layers.prev}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full object-cover ${
              reduceMotion ? "" : "cg-out"
            }`}
          />
        )}

        <img
          key={`cur-${layers.tick}`}
          src={layers.cur}
          alt={alt}
          className={`absolute inset-0 w-full h-full object-cover ${
            layers.tick > 0 ? (reduceMotion ? "cg-fade" : "cg-in") : ""
          }`}
        />
      </div>

      {/* CATEGORY AND DESCRIPTION (shown on hover) */}

      {(category || description) && (
        <div className="absolute inset-x-0 bottom-0 z-10 p-2 sm:p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition duration-300">
          {category && (
            <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
              {category}
            </p>
          )}

          {description && (
            <p className="text-[10px] sm:text-sm font-semibold text-white mt-0.5 line-clamp-2">
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
   COLLAGE
   Light background, rotating three-column image grid.
------------------------------------------------------------------ */

function GalleryCollage({ images, collegeName }) {
  const gridRef = useRef(null);

  const reduceMotion = usePrefersReducedMotion();

  const { seen, active } = useCollageActive(gridRef);

  const n = images.length;

  const slots = n === 0 ? 0 : n === 1 ? 1 : TILE_COUNT;

  const hold = reduceMotion ? 5000 : HOLD_MS;

  const transition = reduceMotion ? 300 : TRANSITION_MS;

  const initial = useMemo(
    () => Array.from({ length: slots }, (_, slot) => (n > 0 ? slot % n : 0)),
    [slots, n]
  );

  const [assign, setAssign] = useState(initial);

  const assignRef = useRef(initial);

  const counterRef = useRef(0);

  const pointerRef = useRef(n > 0 ? slots % n : 0);

  useEffect(() => {
    assignRef.current = initial;
    counterRef.current = 0;
    pointerRef.current = n > 0 ? slots % n : 0;

    setAssign(initial);
  }, [initial, slots, n]);

  // Preload gallery images.
  useEffect(() => {
    images.forEach((item) => {
      if (!item.image) return;

      const img = new Image();

      img.src = item.image;
    });
  }, [images]);

  // Rotate one tile at a time.
  useEffect(() => {
    if (!active || n < 2 || slots === 0) {
      return;
    }

    const stepMs = Math.max(100, Math.round((hold + transition) / slots));

    const id = setInterval(() => {
      const tile = slots - 1 - (counterRef.current++ % slots);

      const next = [...assignRef.current];

      const counts = new Array(n).fill(0);

      next.forEach((value, index) => {
        if (index !== tile) {
          counts[value] += 1;
        }
      });

      let best = -1;

      for (let k = 0; k < n; k++) {
        const candidate = (pointerRef.current + k) % n;

        if (candidate === next[tile]) {
          continue;
        }

        if (best === -1 || counts[candidate] < counts[best]) {
          best = candidate;
        }
      }

      if (best !== -1) {
        next[tile] = best;

        pointerRef.current = (best + 1) % n;

        assignRef.current = next;

        setAssign(next);
      }
    }, stepMs);

    return () => clearInterval(id);
  }, [active, n, slots, hold, transition]);

  if (!n) return null;

  // One image only: show a single wide tile.
  const rows = slots === 1 ? [[1]] : COLLAGE_ROWS;

  let slotCounter = 0;

  return (
    <>
      <style>{COLLAGE_CSS}</style>

      <div
        ref={gridRef}
        className="bg-slate-100 rounded-2xl border border-slate-200 p-2 sm:p-3 flex flex-col gap-1.5 sm:gap-2"
      >
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className={`flex gap-1.5 sm:gap-2 ${
              slots === 1 ? SINGLE_HEIGHT : ROW_HEIGHT
            }`}
          >
            {row.map((grow) => {
              const slot = slotCounter++;
              const item = images[assign[slot] % n];

              if (!item) {
                return null;
              }

              return (
                <CollageTile
                  key={slot}
                  slot={slot}
                  grow={grow}
                  src={item.image}
                  revealed={seen}
                  reduceMotion={reduceMotion}
                  transition={transition}
                  alt={`${collegeName} - ${item.description || "Gallery image"}`}
                  description={item.description}
                  category={item.category}
                />
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------
   VIDEO CAROUSEL
------------------------------------------------------------------ */

function VideoShowcase({ videos, collegeName }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(VIDEO_AUTOPLAY);
  const videoRef = useRef(null);

  const activeVideo = videos[activeIndex];

  const goTo = (index) => {
    const next = (index + videos.length) % videos.length;
    setActiveIndex(next);
    setPlaying(true);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeVideo?.videoUrl) return;

    video.load();
    if (VIDEO_AUTOPLAY) {
      const promise = video.play();
      if (promise?.catch) promise.catch(() => setPlaying(false));
    }
  }, [activeIndex, activeVideo?.videoUrl]);

  if (!videos.length) return null;

  return (
    <section id="videos" className="scroll-mt-24 py-16 sm:py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-7 mb-8 sm:mb-10">
          <SectionHeading
            eyebrow="Watch campus moments"
            title="Experience it. Don't just read about it."
            description={`A visual stream of celebrations, student activities, performances, sports and memorable moments from ${collegeName}.`}
            flush
          />

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              aria-label="Previous video"
              className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-[#0f766e] hover:border-[#0f766e] hover:text-white transition"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              aria-label="Next video"
              className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-[#0f766e] hover:border-[#0f766e] hover:text-white transition"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)]">
          <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.65fr)] min-h-[430px]">
            <div className="relative min-h-[320px] lg:min-h-[560px] bg-slate-100">
              {activeVideo.videoUrl ? (
                <video
                  ref={videoRef}
                  key={activeVideo.id}
                  src={activeVideo.videoUrl}
                  poster={activeVideo.poster || undefined}
                  controls
                  muted
                  playsInline
                  preload="metadata"
                  autoPlay={VIDEO_AUTOPLAY}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => goTo(activeIndex + 1)}
                  className="absolute inset-0 w-full h-full object-contain bg-slate-100"
                />
              ) : activeVideo.poster ? (
                <img
                  src={activeVideo.poster}
                  alt={activeVideo.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-slate-500">
                  Video unavailable
                </div>
              )}

              <div className="pointer-events-none absolute left-5 top-5 flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-700">
                <span className="w-2 h-2 rounded-full bg-[#0f766e] animate-pulse" />
                Campus Video {activeIndex + 1}/{videos.length}
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-9 text-slate-900 bg-[linear-gradient(160deg,#ffffff_0%,#fff7fb_70%,#f8fafc_100%)]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">
                  <Play size={12} fill="currentColor" />
                  Now showing
                </div>

                <h3 className="mt-6 font-display uppercase text-3xl sm:text-4xl leading-tight">
                  {activeVideo.title}
                </h3>

                {activeVideo.description && (
                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    {activeVideo.description}
                  </p>
                )}
              </div>

              <div className="mt-8">
                <div className="flex gap-2 mb-5">
                  {videos.map((video, index) => (
                    <button
                      key={video.id || index}
                      type="button"
                      aria-label={`Play ${video.title}`}
                      onClick={() => goTo(index)}
                      className={`h-1.5 rounded-full transition-all ${
                        index === activeIndex
                          ? "w-10 bg-[#0f766e]"
                          : "w-5 bg-slate-300 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{playing ? "Playing automatically" : "Paused"}</span>
                  <span>Next video follows automatically</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {videos.slice(0, 6).map((video, index) => (
            <button
              type="button"
              key={video.id || index}
              onClick={() => goTo(index)}
              className={`group relative aspect-video overflow-hidden rounded-xl border-2 transition ${
                index === activeIndex ? "border-[#0f766e]" : "border-transparent"
              }`}
            >
              {video.poster ? (
                <img
                  src={video.poster}
                  alt=""
                  className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-slate-200" />
              )}
              <span className="absolute inset-0 bg-black/35 group-hover:bg-black/10 transition" />
              <span className="absolute left-2 bottom-2 w-7 h-7 rounded-full bg-white/90 text-[#0f766e] flex items-center justify-center">
                <Play size={11} fill="currentColor" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------
   EVENTS SHOWCASE
   - Big featured event (image + details) that changes automatically
   - Upcoming / Past tabs
   - Poster strip: click any poster to feature that event
------------------------------------------------------------------ */

const EVENT_ROTATE_MS = 6000;

function DateBadge({ value, small = false }) {
  const d = value ? new Date(value) : null;

  if (!d || Number.isNaN(d.getTime())) return null;

  return (
    <div
      className={`text-center bg-white text-slate-900 shadow-lg ${
        small ? "w-11 rounded-xl py-1.5" : "w-[72px] rounded-2xl py-2.5"
      }`}
    >
      <p
        className={`${
          small ? "text-lg" : "text-3xl"
        } font-extrabold leading-none`}
      >
        {String(d.getDate()).padStart(2, "0")}
      </p>

      <p
        className={`${
          small ? "text-[8px]" : "text-[11px]"
        } mt-1 font-bold uppercase tracking-[0.14em] text-[#f97316]`}
      >
        {d.toLocaleString("en", { month: "short" })}
      </p>
    </div>
  );
}

function EventsShowcase({ upcoming, past, collegeName }) {
  const reduceMotion = usePrefersReducedMotion();

  const [tab, setTab] = useState(upcoming.length > 0 ? "upcoming" : "past");
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const stripRef = useRef(null);

  const currentTab =
    tab === "upcoming" && upcoming.length === 0
      ? "past"
      : tab === "past" && past.length === 0
        ? "upcoming"
        : tab;

  const list = currentTab === "upcoming" ? upcoming : past;
  const safeIndex = list.length ? activeIndex % list.length : 0;
  const featured = list[safeIndex];
  const showTabs = upcoming.length > 0 && past.length > 0;
  const isPast = currentTab === "past";

  const changeTab = (next) => {
    setTab(next);
    setActiveIndex(0);
  };

  const go = (index) => {
    if (!list.length) return;
    setActiveIndex((index + list.length) % list.length);
  };

  // Change the featured event automatically.
  useEffect(() => {
    if (paused || reduceMotion || list.length < 2) return;

    const id = setInterval(() => {
      setActiveIndex((index) => (index + 1) % list.length);
    }, EVENT_ROTATE_MS);

    return () => clearInterval(id);
  }, [paused, reduceMotion, list.length, currentTab]);

  // Keep the active poster centered in the strip.
  useEffect(() => {
    const strip = stripRef.current;
    const card = strip?.children[safeIndex];

    if (!strip || !card) return;

    strip.scrollTo({
      left: card.offsetLeft - strip.clientWidth / 2 + card.clientWidth / 2,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [safeIndex, currentTab, reduceMotion]);

  if (!featured) return null;

  const hasRange =
    featured.endDate && featured.endDate !== featured.date;

  return (
    <section
      id="events"
      className="scroll-mt-20 py-16 sm:py-20 lg:py-28 bg-teal-50 overflow-hidden"
    >
      <style>{`
        @keyframes es-zoom {
          from { opacity: 0; transform: scale(1.08); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes es-rise {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .es-zoom { animation: es-zoom 900ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .es-rise { animation: es-rise 600ms ease-out both; }
        .es-strip { scrollbar-width: none; }
        .es-strip::-webkit-scrollbar { display: none; }
        @media (prefers-reduced-motion: reduce) {
          .es-zoom, .es-rise { animation: none; }
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        {/* HEADER */}

        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-7 mb-8 sm:mb-10">
          <SectionHeading
            eyebrow="Beyond the classroom"
            title={`Events that bring ${collegeName} to life`}
            description="Festivals, competitions, performances and celebrations. See what is coming next and relive the moments that made it special."
            flush
          />

          <div className="flex flex-wrap items-center gap-3">
            {showTabs && (
              <div className="inline-flex rounded-full bg-slate-100 p-1">
                {[
                  ["upcoming", "Upcoming", upcoming.length],
                  ["past", "Past events", past.length],
                ].map(([id, label, count]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => changeTab(id)}
                    className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold transition ${
                      currentTab === id
                        ? "bg-[#0f766e] text-white shadow-md"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                    <span className="ml-2 opacity-70">{count}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(safeIndex - 1)}
                aria-label="Previous event"
                className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-[#0f766e] hover:border-[#0f766e] hover:text-white transition"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                onClick={() => go(safeIndex + 1)}
                aria-label="Next event"
                className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-[#0f766e] hover:border-[#0f766e] hover:text-white transition"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* FEATURED EVENT */}

        <div
          className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.9fr)] overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.12)]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="relative min-h-[300px] sm:min-h-[420px] lg:min-h-[520px] overflow-hidden bg-slate-200">
            {featured.image ? (
              <img
                key={`${currentTab}-${featured.id}-${safeIndex}`}
                src={featured.image}
                alt={featured.title}
                className="es-zoom absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-teal-100" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/5 to-transparent" />

            <div className="absolute left-5 top-5 sm:left-7 sm:top-7">
              <DateBadge value={featured.date} />
            </div>

            <div className="absolute right-5 top-5 sm:right-7 sm:top-7 flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-700">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPast ? "bg-slate-400" : "bg-[#0f766e] animate-pulse"
                }`}
              />
              {isPast ? "Past event" : "Upcoming"}
            </div>
          </div>

          <div className="flex flex-col justify-between p-7 sm:p-9 lg:p-10 text-slate-900 bg-[linear-gradient(160deg,#ffffff_0%,#fff7fb_70%,#f8fafc_100%)]">
            <div key={`${currentTab}-${safeIndex}`} className="es-rise">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#f97316]">
                {isPast ? "Moments from campus" : "Save the date"}
              </p>

              <h3 className="mt-4 font-display uppercase text-3xl sm:text-4xl lg:text-5xl leading-[1.05]">
                {featured.title}
              </h3>

              {featured.description && (
                <p className="mt-4 text-sm leading-7 text-slate-600 line-clamp-4">
                  {featured.description}
                </p>
              )}

              <div className="mt-6 flex flex-wrap gap-2.5">
                {featured.date && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
                    <CalendarDays size={14} />
                    {formatEventDate(featured.date)}
                    {hasRange ? ` - ${formatEventDate(featured.endDate)}` : ""}
                  </span>
                )}

                {featured.time && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
                    <Clock size={14} />
                    {featured.time}
                  </span>
                )}

                {featured.location && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
                    <MapPin size={14} />
                    {featured.location}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-4">
              {featured.href ? (
                <a
                  href={featured.href}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#0f766e] text-white pl-5 pr-3 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#115e59] transition"
                >
                  View event
                  <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-300 group-hover:translate-x-0.5"
                    />
                  </span>
                </a>
              ) : (
                <span />
              )}

              <p className="text-sm font-semibold text-slate-500 tabular-nums">
                {String(safeIndex + 1).padStart(2, "0")}
                <span className="mx-1 text-slate-300">/</span>
                {String(list.length).padStart(2, "0")}
              </p>
            </div>
          </div>
        </div>

        {/* POSTER STRIP */}

        {list.length > 1 && (
          <div
            ref={stripRef}
            className="es-strip relative mt-6 flex gap-3 sm:gap-4 overflow-x-auto pb-3 pt-2 snap-x"
          >
            {list.map((event, index) => {
              const isActive = index === safeIndex;

              return (
                <button
                  type="button"
                  key={`${event.id}-${index}`}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${event.title}`}
                  className={`group relative shrink-0 snap-start w-[150px] sm:w-[190px] lg:w-[210px] aspect-[3/4] overflow-hidden rounded-2xl border-2 text-left transition duration-300 ${
                    isActive
                      ? "border-[#0f766e] shadow-xl shadow-[#0f766e]/20 -translate-y-1"
                      : "border-transparent opacity-70 hover:opacity-100 hover:-translate-y-1"
                  }`}
                >
                  {event.image ? (
                    <img
                      src={event.image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-teal-100" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/5 to-transparent" />

                  <div className="absolute left-3 top-3">
                    <DateBadge value={event.date} small />
                  </div>

                  <p className="absolute inset-x-3 bottom-3 text-sm font-bold leading-tight text-white line-clamp-2">
                    {event.title}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------
   SECTION HEADING
------------------------------------------------------------------ */

function SectionHeading({ eyebrow, title, description, center = false, flush = false }) {
  return (
    <div
      className={`max-w-3xl ${flush ? "" : "mb-10 sm:mb-14"} ${
        center ? "mx-auto text-center" : ""
      }`}
    >
      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.4em] text-[#0f766e]">
        {eyebrow}
      </p>

      <h2 className="mt-3 font-display uppercase text-4xl sm:text-5xl lg:text-6xl leading-[1.02] text-slate-900">
        {title}
      </h2>

      {description && (
        <p className="mt-4 text-slate-600 leading-7 max-w-2xl">{description}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
   MAIN COLLEGE PAGE
------------------------------------------------------------------ */

export default function CollegePage() {
  const { slug } = useParams();

  const demoData = collegeDemoData[slug];

  const [college, setCollege] = useState(demoData || null);

  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState("All");

  const [galleryCategories, setGalleryCategories] = useState([]);

  /* --------------------------------------------------------------
     LOAD COLLEGE API
  -------------------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    const loadCollege = async () => {
      setCollege(demoData || null);

      setLoading(true);

      try {
        const response = await fetch(`${API_BASE}/public/colleges/${slug}/`);

        if (!response.ok) {
          throw new Error("Unable to load college information.");
        }

        const responseData = await response.json();

        if (cancelled) return;

        const realData =
          responseData?.data &&
          !Array.isArray(responseData.data) &&
          typeof responseData.data === "object"
            ? responseData.data
            : responseData;

        // Normalize categories from backend.
        const apiCategories = getList(realData.gallery_categories)
          .map(normalizeCategory)
          .filter(Boolean);

        // Build category lookup using database IDs.
        const categoryMap = new Map(
          apiCategories
            .filter((category) => category.id)
            .map((category) => [String(category.id), category])
        );

        // Normalize images using category lookup.
        const mergedData = mergeCollegeData(
          demoData,
          realData,
          categoryMap,
          apiCategories
        );

        setCollege(mergedData);

        setGalleryCategories(apiCategories);
      } catch (error) {
        console.error("College loading error:", error);

        if (!cancelled) {
          setCollege(demoData || null);

          setGalleryCategories([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (slug) {
      loadCollege();
    }

    return () => {
      cancelled = true;
    };
  }, [slug]);

  /* --------------------------------------------------------------
     COLLEGE DATA
  -------------------------------------------------------------- */

  const achievements = college?.achievements || [];

  const courses = college?.courses || [];

  const gallery = college?.gallery || [];

  const events = useMemo(() => getEventList(college), [college]);

  const videos = useMemo(() => getVideoList(college), [college]);

  const upcomingEvents = useMemo(
    () => events.filter((event) => !isPastEvent(event)),
    [events]
  );

  const pastEvents = useMemo(
    () => events.filter(isPastEvent),
    [events]
  );

  /* --------------------------------------------------------------
     FOOTER DATA
  -------------------------------------------------------------- */

  const footer = useMemo(() => getFooterDetails(college), [college]);

  const hasContactDetails = Boolean(
    footer.address ||
      footer.phones.length ||
      footer.emails.length ||
      footer.website
  );

  const hasSocialLinks = Boolean(
    footer.instagram ||
      footer.facebook ||
      footer.twitter ||
      footer.linkedin ||
      footer.youtube
  );

  /* --------------------------------------------------------------
     CATEGORY FILTER OPTIONS
  -------------------------------------------------------------- */

  const categories = useMemo(() => {
    const unique = new Map();

    galleryCategories.forEach((category) => {
      if (!category?.id || !isValidCategoryName(category.name)) {
        return;
      }

      const key = String(category.id);

      if (!unique.has(key)) {
        unique.set(key, category);
      }
    });

    return Array.from(unique.values());
  }, [galleryCategories]);

  /* --------------------------------------------------------------
     FILTER GALLERY BY CATEGORY ID
  -------------------------------------------------------------- */

  const filteredImages = useMemo(() => {
    const validImages = gallery.filter((item) => item.image);

    if (activeCategory === "All") {
      return validImages;
    }

    return validImages.filter(
      (item) => String(item.categoryId) === String(activeCategory)
    );
  }, [gallery, activeCategory]);

  /* --------------------------------------------------------------
     RESET FILTER WHEN COLLEGE CHANGES
  -------------------------------------------------------------- */

  useEffect(() => {
    setActiveCategory("All");
  }, [slug]);

  /* --------------------------------------------------------------
     LOADING
  -------------------------------------------------------------- */

  if (loading && !college) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#0f766e] border-t-transparent rounded-full animate-spin mx-auto" />

          <p className="mt-4 text-slate-600">Loading college website...</p>
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------
     NOT FOUND
  -------------------------------------------------------------- */

  if (!college) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900 px-5 text-center">
        <Building2 size={52} className="text-slate-300 mb-5" />

        <h1 className="font-display uppercase text-4xl text-slate-900">College Not Found</h1>

        <p className="text-slate-600 mt-3">
          We couldn't find a college with this address.
        </p>

        <Link
          to="/"
          className="mt-7 bg-[#0f766e] text-white px-6 py-3 rounded-full font-semibold"
        >
          Go Home
        </Link>
      </div>
    );
  }

  /* --------------------------------------------------------------
     NAVBAR LINKS (only sections that actually exist on the page)
  -------------------------------------------------------------- */

  const navLinks = [
    { id: "home", label: "Home" },
    { id: "about", label: "About" },
    courses.length > 0 && { id: "courses", label: "Courses" },
    achievements.length > 0 && { id: "achievements", label: "Achievements" },
    events.length > 0 && { id: "events", label: "Events" },
    videos.length > 0 && { id: "videos", label: "Videos" },
    { id: "gallery", label: "Gallery" },
  ].filter(Boolean);

  const ctaHref = "#footer";
  const heroTitle = college.heroTitle || `Shape Your Future With ${college.name}`;
  const heroTitleParts = heroTitle.split(/(chapter|future)/i);

  /* ----------------------------------------------------------------
     PAGE
  ---------------------------------------------------------------- */

  const year = new Date().getFullYear();
  const heroMeta = [year, college.name, college.location].filter(Boolean).join(" | ");
  const aboutImage = gallery[0]?.image || college.hero_background_image || "";
  const footerImage = gallery[1]?.image || gallery[0]?.image || college.hero_background_image || "";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <style>{FONT_CSS}</style>

      {/* ==========================================================
          NAVBAR
      ========================================================== */}

      <Navbar college={college} links={navLinks} ctaHref={ctaHref} />

      {/* ==========================================================
          HERO
      ========================================================== */}

      <section
        id="home"
        className="relative isolate flex min-h-[72svh] items-start overflow-hidden bg-slate-100 text-slate-900 sm:min-h-[78svh]"
      >
        {college.hero_background_image ? (
          <img
            src={college.hero_background_image}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 -z-20 bg-gradient-to-br from-slate-100 via-teal-50 to-white" />
        )}

        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(248,250,252,0.52)_0%,rgba(248,250,252,0.34)_40%,rgba(248,250,252,0.86)_82%,#f8fafc_100%)]" />

        <div className="relative mx-auto w-full max-w-7xl px-5 pt-36 pb-12 sm:px-8 sm:pt-40 sm:pb-14">
          <p className="inline-flex items-center gap-3 text-[10px] sm:text-xs font-bold uppercase tracking-[0.3em] text-slate-700">
            <span className="h-px w-10 bg-[#f97316]" />
            {college.full_name || college.name}
          </p>

          <h1 className="mt-6 max-w-5xl font-display uppercase leading-[0.95] text-slate-900 text-[3.4rem] sm:text-8xl lg:text-[9.5rem]">
            {heroTitleParts.map((part, index) =>
              /^(chapter|future)$/i.test(part) ? (
                <span
                  key={index}
                  className="relative isolate inline-block px-[0.12em] text-white"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 inset-y-[0.14em] -z-10 -skew-x-12 bg-[#f97316]"
                  />
                  {part}
                </span>
              ) : (
                part
              )
            )}
          </h1>

          <p className="mt-6 text-sm sm:text-base font-bold tracking-wide text-slate-700">
            {heroMeta}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#about"
              className="group inline-flex items-center gap-2 rounded-full bg-[#0f766e] pl-6 pr-3 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#115e59] transition"
            >
              Explore
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                <ArrowRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </span>
            </a>

            <a
              href={ctaHref}
              className="inline-flex items-center rounded-full border border-slate-300 bg-white/70 px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-800 hover:border-[#0f766e] hover:bg-[#0f766e] hover:text-white transition"
            >
              Contact us
            </a>
          </div>
        </div>
      </section>

      {/* ==========================================================
          ABOUT
      ========================================================== */}

      <section id="about" className="scroll-mt-20 bg-[#f7fbfa] py-8 sm:py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,280px)_1fr] sm:gap-7 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-10">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border-4 border-teal-100 bg-slate-100">
              {aboutImage ? (
                <img
                  src={aboutImage}
                  alt={college.name}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-teal-100" />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />

              <p className="absolute bottom-4 left-5 -rotate-3 font-brush text-3xl text-white sm:text-4xl">
                About us
              </p>
            </div>

            <p className="whitespace-pre-line text-justify text-sm leading-7 text-slate-700 sm:text-base sm:leading-8 first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:leading-[0.8] first-letter:text-[#0f766e]">
              {college.about || "College information will be updated soon."}
            </p>
          </div>
        </div>
      </section>

      {/* ==========================================================
          GALLERY COLLAGE
      ========================================================== */}

      <section
        id="gallery"
        className="scroll-mt-20 bg-white py-10 sm:py-14 lg:py-16"
      >
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="mb-6 text-center sm:mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.5em] text-[#f97316]">
              Gallery
            </p>

            <h2 className="mt-2 font-display uppercase text-3xl leading-[1.02] text-slate-900 sm:text-4xl lg:text-5xl">
              See campus life in motion
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Browse a living collage of student life, arts, sports, celebrations,
              clubs and campus experiences.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                  activeCategory === "All"
                    ? "bg-[#0f766e] text-white shadow-md"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-[#0f766e] hover:text-[#0f766e]"
                }`}
              >
                All
              </button>

              {categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => setActiveCategory(String(category.id))}
                  className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                    activeCategory === String(category.id)
                      ? "bg-[#0f766e] text-white shadow-md"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-[#0f766e] hover:text-[#0f766e]"
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {filteredImages.length > 0 ? (
            <GalleryCollage
              key={activeCategory}
              images={filteredImages}
              collegeName={college.name}
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 py-12 text-center">
              <ImageIcon size={42} className="mx-auto text-slate-300" />
              <h3 className="mt-4 font-display uppercase text-2xl text-slate-900">
                {gallery.length === 0
                  ? "Gallery Coming Soon"
                  : activeCategory === "All"
                    ? "No gallery images available"
                    : `No ${
                        categories.find(
                          (category) => String(category.id) === activeCategory
                        )?.name || ""
                      } images yet`}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Images uploaded by the college manager will appear here.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ==========================================================
          ACHIEVEMENTS
      ========================================================== */}

      {achievements.length > 0 && (
        <section id="achievements" className="scroll-mt-20 bg-teal-50 py-6">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-px overflow-hidden border-y border-teal-100 bg-teal-100">
              {achievements.map((item, index) => (
                <div
                  key={item.id || index}
                  className="min-w-0 bg-white px-3 py-9 text-center"
                >
                  <p className="font-display text-4xl leading-tight text-slate-900 sm:text-5xl">
                    {item.value}
                  </p>

                  <h3 className="mt-2 text-[10px] font-bold uppercase leading-tight tracking-[0.2em] text-[#0f766e] sm:text-xs">
                    {item.title}
                  </h3>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================
          COURSES
      ========================================================== */}

      {courses.length > 0 && (
        <section id="courses" className="scroll-mt-20 bg-white py-20 lg:py-28">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            <SectionHeading
              eyebrow="Academic opportunities"
              title="Explore Our Programmes"
              description={`Discover the academic programmes offered by ${college.name}.`}
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, index) => (
                <div
                  key={course.id || index}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#0f766e] hover:shadow-lg"
                >
                  <span className="absolute right-5 top-3 font-display text-6xl text-slate-100 transition group-hover:text-[#0f766e]/30">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 transition group-hover:border-[#0f766e] group-hover:bg-[#0f766e]">
                    <BookOpen size={24} className="text-[#0f766e] transition group-hover:text-white" />
                  </div>

                  <h3 className="mt-6 font-display uppercase text-2xl leading-tight text-slate-900">
                    {course.name || course.title}
                  </h3>

                  <p className="mt-2 text-sm text-slate-600">
                    {course.level || course.description || "Academic Programme"}
                  </p>

                  {course.duration && (
                    <p className="mt-3 text-sm text-slate-600">
                      Duration: {course.duration}
                    </p>
                  )}

                  <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#0f766e]">
                    Programme Details
                    <ArrowRight size={16} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================
          EVENTS
      ========================================================== */}

      {events.length > 0 && (
        <EventsShowcase
          upcoming={upcomingEvents}
          past={pastEvents}
          collegeName={college.name}
        />
      )}

      {/* ==========================================================
          VIDEOS
      ========================================================== */}

      {videos.length > 0 && (
        <VideoShowcase videos={videos} collegeName={college.name} />
      )}

      {/* ==========================================================
          FOOTER
      ========================================================== */}

      <footer
        id="footer"
        className="relative isolate overflow-hidden border-t border-slate-200 bg-white text-slate-800"
      >
        {footerImage && (
          <img
            src={footerImage}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover opacity-[0.4]"
          />
        )}

        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/80 via-white/75 to-white/85" />

        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10">
            {/* ====================================================
                LEFT: LOGO, TAGLINE, SOCIAL
            ==================================================== */}

            <div className="max-w-xl">
              {college.logo && (
                <span className="inline-flex rounded-2xl border border-slate-100 bg-white px-4 py-3">
                  <img
                    src={college.logo}
                    alt={`${college.name} logo`}
                    className="h-14 w-auto max-w-full object-contain object-left sm:h-16"
                  />
                </span>
              )}

              <p className="mt-6 font-serif text-3xl italic text-slate-600 sm:text-4xl">
                Shape your future at
              </p>

              <p className="mt-1 font-display uppercase text-3xl text-slate-900 sm:text-4xl">
                {college.name}
              </p>

              {hasSocialLinks && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <SocialLink href={footer.facebook} label="Facebook">
                    <FacebookIcon />
                  </SocialLink>

                  <SocialLink href={footer.youtube} label="YouTube">
                    <YoutubeIcon />
                  </SocialLink>

                  <SocialLink href={footer.instagram} label="Instagram">
                    <InstagramIcon />
                  </SocialLink>

                  <SocialLink href={footer.linkedin} label="LinkedIn">
                    <LinkedinIcon />
                  </SocialLink>

                  <SocialLink href={footer.twitter} label="X / Twitter">
                    <XIcon />
                  </SocialLink>
                </div>
              )}
            </div>

            {/* ====================================================
                RIGHT: FIND US + EXPLORE
            ==================================================== */}

            <div className="grid gap-10 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-14">
              <div>
                <h3 className="font-display uppercase text-2xl text-[#0f766e]">
                  Find us
                </h3>

                <div className="mt-7 space-y-6">
                  {/* ADDRESS */}

                  {footer.address && (
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50">
                        <MapPin size={19} className="text-[#f97316]" />
                      </div>

                      <p className="whitespace-pre-line pt-1.5 leading-7 text-slate-700">
                        {footer.address}
                      </p>
                    </div>
                  )}

                  {/* PHONES */}

                  {footer.phones.length > 0 && (
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50">
                        <Phone size={19} className="text-[#f97316]" />
                      </div>

                      <div className="flex flex-col pt-1">
                        {footer.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="leading-8 text-slate-700 transition hover:text-[#0f766e]"
                          >
                            {phone}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* EMAILS */}

                  {footer.emails.length > 0 && (
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50">
                        <Mail size={19} className="text-[#f97316]" />
                      </div>

                      <div className="flex flex-col pt-1">
                        {footer.emails.map((email) => (
                          <a
                            key={email}
                            href={`mailto:${email}`}
                            className="break-all leading-8 text-slate-700 transition hover:text-[#0f766e]"
                          >
                            {email}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* WEBSITE */}

                  {footer.website && (
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50">
                        <Globe size={19} className="text-[#f97316]" />
                      </div>

                      <a
                        href={footer.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all pt-1.5 leading-7 text-slate-700 transition hover:text-[#0f766e]"
                      >
                        {footer.website
                          .replace(/^https?:\/\//, "")
                          .replace(/\/$/, "")}
                      </a>
                    </div>
                  )}

                  {/* NO CONTACT INFORMATION */}

                  {!hasContactDetails && (
                    <p className="leading-7 text-slate-500">
                      Contact information will be updated soon.
                    </p>
                  )}
                </div>
              </div>

              <nav aria-label="Footer navigation">
                <h3 className="font-display uppercase text-2xl text-[#0f766e]">
                  Explore
                </h3>

                <div className="mt-7 flex flex-col items-start gap-3.5">
                  {navLinks.map((link) => (
                    <a
                      key={link.id}
                      href={`#${link.id}`}
                      className="text-slate-700 transition hover:text-[#0f766e]"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </nav>
            </div>
          </div>

          {/* ======================================================
              COPYRIGHT
          ====================================================== */}

          <div className="mt-14 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              © {year} {college.name}. All rights reserved.
            </p>

            <p className="text-sm text-slate-400">Powered by College Catalogue</p>
          </div>
        </div>
      </footer>
    </div>
  );
}