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

const EVENT_MARQUEE_SPEED = 34;
const VIDEO_AUTOPLAY = true;

// Collage layout: a 3-column grid with big, tall and small tiles.
// Tiles are placed in order, left to right, top to bottom:
//   row 1-2: small | big (2 cols x 2 rows)
//   row 2-3: tall  | small, tall
//   row 4-5: big (2 cols x 2 rows) | tall, small
//   row 6:   small | small | small
const TILE_SPANS = [
  "col-span-1 row-span-1",
  "col-span-2 row-span-2",
  "col-span-1 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-2",
  "col-span-2 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
];

const TILE_COUNT = TILE_SPANS.length;

const tileClass = (slot, slots) =>
  slots === 1 ? "col-span-3 row-span-2" : TILE_SPANS[slot];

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
      className="w-11 h-11 flex items-center justify-center rounded-full bg-blue-50 text-[#2D59B2] hover:bg-[#2D59B2] hover:text-white hover:-translate-y-0.5 transition-all duration-300"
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
        className={`max-w-7xl mx-auto border shadow-[0_12px_36px_rgba(8,20,45,0.14)] backdrop-blur-xl transition-all duration-300 ${
          scrolled || open
            ? "bg-white/90 border-white/70"
            : "bg-white/75 border-white/55"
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
            <img
              src={college.logo}
              alt={college.name}
              className={`w-auto max-w-[160px] sm:max-w-[180px] object-contain shrink-0 transition-all duration-300 ${
                scrolled ? "h-9 sm:h-10" : "h-10 sm:h-12"
              }`}
            />
          ) : (
            <>
              <span className="w-11 h-11 rounded-xl bg-[#2D59B2] text-white flex items-center justify-center shrink-0">
                <GraduationCap size={24} />
              </span>

              <span className="font-bold text-lg text-slate-900 truncate">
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
                className={`py-2 text-[10px] uppercase tracking-[0.16em] font-bold transition-all duration-200 ${
                  isActive
                    ? "text-[#2D59B2]"
                    : "text-slate-700 hover:text-[#2D59B2]"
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
            className="group hidden sm:inline-flex items-center gap-2 bg-[#2D59B2] text-white pl-5 pr-3 py-2.5 rounded-full text-[10px] uppercase tracking-wider font-bold shadow-md shadow-blue-900/15 hover:bg-[#234990] hover:shadow-lg hover:shadow-blue-900/20 transition-all duration-300"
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
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded-full border border-slate-200 bg-white/70 text-slate-700 hover:border-[#2D59B2] hover:text-[#2D59B2] transition"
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
                      ? "bg-blue-50 text-[#2D59B2]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {link.label}

                  <ArrowRight
                    size={17}
                    className={isActive ? "opacity-100" : "opacity-30"}
                  />
                </a>
              );
            })}

            <a
              href={ctaHref}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="mt-3 inline-flex items-center justify-center gap-2 bg-[#2D59B2] text-white px-5 py-3.5 rounded-xl text-base font-semibold hover:bg-[#234990] transition"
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
  spanClass,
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

  useEffect(() => {
    setLayers((current) =>
      current.cur === src
        ? current
        : {
            cur: src,
            prev: current.cur,
            tick: current.tick + 1,
          }
    );
  }, [src]);

  return (
    <div
      className={`group relative min-w-0 overflow-hidden bg-slate-200 ${spanClass} ${
        revealed && !reduceMotion ? "cg-pop" : ""
      }`}
      style={{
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
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover ${
              reduceMotion ? "" : "cg-out"
            }`}
          />
        )}

        <img
          key={`cur-${layers.tick}`}
          src={layers.cur}
          alt={alt}
          decoding="async"
          loading="lazy"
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
   Black background, staggered centered rows (2 / 3 / 3 / 3 / 2).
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

  return (
    <>
      <style>{COLLAGE_CSS}</style>

      <div
        ref={gridRef}
        className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4 auto-rows-[min(20.5vw,260px)]"
      >
        {Array.from({ length: slots }, (_, slot) => {
          const item = images[assign[slot] % n];

          if (!item) {
            return null;
          }

          return (
            <CollageTile
              key={slot}
              slot={slot}
              spanClass={tileClass(slot, slots)}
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
    <section id="videos" className="scroll-mt-24 py-14 sm:py-18 lg:py-24 bg-[#f5f8fc]">
      <div className="max-w-7xl mx-auto px-5 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-7 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#2D59B2]">
              Watch campus moments
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900">
              Experience it. Don&apos;t just read about it.
            </h2>
            <p className="mt-4 text-slate-500 leading-7 max-w-xl">
              A visual stream of celebrations, student activities, performances,
              sports and memorable moments from {collegeName}.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => goTo(activeIndex - 1)}
              aria-label="Previous video"
              className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:bg-[#2D59B2] hover:text-white hover:border-[#2D59B2] transition"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              onClick={() => goTo(activeIndex + 1)}
              aria-label="Next video"
              className="w-11 h-11 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:bg-[#2D59B2] hover:text-white hover:border-[#2D59B2] transition"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 shadow-[0_30px_80px_rgba(15,35,65,0.18)]">
          <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.65fr)] min-h-[430px]">
            <div className="relative min-h-[320px] lg:min-h-[560px] bg-black">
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
                  className="absolute inset-0 w-full h-full object-contain bg-black"
                />
              ) : activeVideo.poster ? (
                <img
                  src={activeVideo.poster}
                  alt={activeVideo.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-white/60">
                  Video unavailable
                </div>
              )}

              <div className="pointer-events-none absolute left-5 top-5 flex items-center gap-2 rounded-full bg-black/45 backdrop-blur-md px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                <span className="w-2 h-2 rounded-full bg-[#ec0878] animate-pulse" />
                Campus Video {activeIndex + 1}/{videos.length}
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-9 text-white bg-[linear-gradient(145deg,#173f7b_0%,#122c55_58%,#0d203d_100%)]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
                  <Play size={12} fill="currentColor" />
                  Now showing
                </div>

                <h3 className="mt-6 text-2xl sm:text-3xl font-bold leading-tight">
                  {activeVideo.title}
                </h3>

                {activeVideo.description && (
                  <p className="mt-4 text-sm leading-7 text-white/70">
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
                          ? "w-10 bg-white"
                          : "w-5 bg-white/25 hover:bg-white/50"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-white/55">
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
                index === activeIndex ? "border-[#2D59B2]" : "border-transparent"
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
              <span className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition" />
              <span className="absolute left-2 bottom-2 w-7 h-7 rounded-full bg-white/90 text-[#2D59B2] flex items-center justify-center">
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
   EVENT MARQUEE
------------------------------------------------------------------ */

function EventMarquee({ title, eyebrow, events, direction = "left", accent = "blue" }) {
  if (!events.length) return null;

  const repeated = [...events, ...events, ...events];
  const accentClass = accent === "pink" ? "text-[#ec0878]" : "text-[#2D59B2]";

  return (
    <section className="py-10 sm:py-12 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 lg:px-8 mb-6 flex items-end justify-between gap-5">
        <div>
          <p className={`text-[10px] font-extrabold uppercase tracking-[0.24em] ${accentClass}`}>
            {eyebrow}
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">{title}</h2>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-400">
          <span className="w-8 h-px bg-slate-200" />
          Swipe to explore
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 w-24 z-10 bg-gradient-to-r from-white to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-24 z-10 bg-gradient-to-l from-white to-transparent pointer-events-none" />

        <div
          className={`flex w-max gap-4 ${direction === "right" ? "event-marquee-right" : "event-marquee-left"}`}
          style={{ "--event-speed": `${Math.max(22, EVENT_MARQUEE_SPEED)}s` }}
        >
          {repeated.map((event, index) => (
            <a
              key={`${event.id}-${index}`}
              href={event.href || undefined}
              onClick={(e) => !event.href && e.preventDefault()}
              className="group relative w-[250px] sm:w-[300px] lg:w-[340px] aspect-[16/10] overflow-hidden rounded-2xl bg-slate-100 border border-slate-200 shrink-0"
            >
              {event.image ? (
                <img
                  src={event.image}
                  alt={event.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-100" />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
                <div className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.14em] text-white/75">
                  {event.date && <span>{formatEventDate(event.date)}</span>}
                  {event.time && <span>{event.time}</span>}
                </div>
                <h3 className="mt-1 text-base sm:text-lg font-bold line-clamp-2">{event.title}</h3>
              </div>
            </a>
          ))}
        </div>
      </div>

      <style>{`
        .event-marquee-left,
        .event-marquee-right {
          animation-duration: var(--event-speed);
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          animation-play-state: running;
        }
        .event-marquee-left { animation-name: event-left; }
        .event-marquee-right { animation-name: event-right; }
        .event-marquee-left:hover,
        .event-marquee-right:hover { animation-play-state: paused; }
        @keyframes event-left {
          from { transform: translateX(0); }
          to { transform: translateX(-33.3333%); }
        }
        @keyframes event-right {
          from { transform: translateX(-33.3333%); }
          to { transform: translateX(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .event-marquee-left,
          .event-marquee-right { animation: none; }
        }
      `}</style>
    </section>
  );
}

/* ------------------------------------------------------------------
   EVENT COLLAGE
------------------------------------------------------------------ */

function EventCollage({ events }) {
  const cards = events.slice(0, 14);
  if (!cards.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 auto-rows-[150px] sm:auto-rows-[170px] gap-3">
      {cards.map((event, index) => {
        const layout = [
          "col-span-2 row-span-2",
          "col-span-1 row-span-1",
          "col-span-1 row-span-2",
          "col-span-2 row-span-1",
          "col-span-1 row-span-1",
          "col-span-1 row-span-2",
          "col-span-2 row-span-2",
          "col-span-1 row-span-1",
          "col-span-1 row-span-1",
          "col-span-2 row-span-1",
          "col-span-1 row-span-2",
          "col-span-1 row-span-1",
          "col-span-2 row-span-2",
          "col-span-1 row-span-1",
        ][index % 14];

        return (
          <a
            key={event.id || index}
            href={event.href || undefined}
            onClick={(e) => !event.href && e.preventDefault()}
            className={`group relative overflow-hidden rounded-2xl bg-slate-100 ${layout}`}
          >
            {event.image ? (
              <img
                src={event.image}
                alt={event.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-110"
              />
            ) : (
              <div className="absolute inset-0 bg-slate-200" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-90" />
            <div className="absolute left-0 right-0 bottom-0 p-4 text-white">
              {event.date && (
                <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.15em] font-bold text-white/70">
                  <CalendarDays size={11} />
                  {formatEventDate(event.date)}
                </div>
              )}
              <h3 className="mt-1 text-sm sm:text-base font-bold leading-tight line-clamp-2">
                {event.title}
              </h3>
            </div>
            <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
              <ExternalLink size={14} />
            </span>
          </a>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------
   SECTION HEADING
------------------------------------------------------------------ */

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="max-w-2xl mb-12">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#2D59B2]">
        {eyebrow}
      </p>

      <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mt-3">
        {title}
      </h2>

      {description && (
        <p className="text-slate-500 leading-7 mt-4">{description}</p>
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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#2D59B2] border-t-transparent rounded-full animate-spin mx-auto" />

          <p className="mt-4 text-slate-500">Loading college website...</p>
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------
     NOT FOUND
  -------------------------------------------------------------- */

  if (!college) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-5 text-center">
        <Building2 size={52} className="text-slate-400 mb-5" />

        <h1 className="text-3xl font-bold text-slate-800">College Not Found</h1>

        <p className="text-slate-500 mt-3">
          We couldn't find a college with this address.
        </p>

        <Link
          to="/"
          className="mt-7 bg-[#2D59B2] text-white px-6 py-3 rounded-lg"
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
    videos.length > 0 && { id: "videos", label: "Videos" },
    events.length > 0 && { id: "events", label: "Events" },
    { id: "gallery", label: "Gallery" },
  ].filter(Boolean);

  const ctaHref = "#footer";
  const heroTitle = college.heroTitle || `Shape Your Future With ${college.name}`;
  const heroTitleParts = heroTitle.split(/(chapter|future)/i);

  /* ----------------------------------------------------------------
     PAGE
  ---------------------------------------------------------------- */

  return (
    <div className="min-h-screen bg-[#fbfcfe] text-slate-800">
      {/* ==========================================================
          NAVBAR
      ========================================================== */}

      <Navbar college={college} links={navLinks} ctaHref={ctaHref} />

      {/* ==========================================================
          HERO
      ========================================================== */}

      <section
        id="home"
        className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-gradient-to-br from-blue-950 via-slate-900 to-slate-950 text-white"
        style={{
          backgroundImage: college.hero_background_image
            ? `linear-gradient(
                180deg,
                rgba(8, 20, 45, 0.28) 0%,
                rgba(8, 20, 45, 0.48) 55%,
                rgba(8, 20, 45, 0.68) 100%
              ), url("${college.hero_background_image}")`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/10 via-transparent to-slate-950/20" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-28 pb-32 sm:px-8">
          <div className="mx-auto max-w-6xl text-center">
            <div className="flex items-center justify-center gap-4 text-[10px] sm:text-xs font-bold uppercase tracking-[0.3em] text-white/90">
              <span className="h-px w-8 bg-amber-400/80" />
              {college.full_name || college.name}
              <span className="h-px w-8 bg-amber-400/80" />
            </div>

            <h1 className="mt-8 text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-8xl">
              {heroTitleParts.map((part, index) =>
                /^(chapter|future)$/i.test(part) ? (
                  <span key={index} className="text-[#ec0878]">
                    {part}
                  </span>
                ) : (
                  part
                )
              )}
            </h1>

            <p className="mt-7 text-[10px] sm:text-xs font-bold uppercase tracking-[0.28em] text-white/85">
              Shape your future at {college.name}
            </p>
          </div>
        </div>

        {college.location && (
          <p className="absolute bottom-7 right-6 z-10 text-right text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.22em] text-white/90">
            {college.location}
          </p>
        )}
      </section>

      {/* ==========================================================
          ABOUT
      ========================================================== */}

      <section id="about" className="scroll-mt-20 py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <SectionHeading
            eyebrow="Get to know us"
            title={`Discover ${college.name}`}
            description="Learn about our institution and the opportunities we provide."
          />

          <p className="max-w-4xl text-slate-600 leading-8 text-lg whitespace-pre-line">
            {college.about || "College information will be updated soon."}
          </p>
        </div>
      </section>

      {/* ==========================================================
          ACHIEVEMENTS
      ========================================================== */}

      {achievements.length > 0 && (
        <section id="achievements" className="scroll-mt-20 py-8 lg:py-10 bg-white">
          <div className="w-full bg-[#12395f] text-white">
            <div className="mx-auto grid max-w-5xl grid-cols-[repeat(auto-fit,minmax(140px,1fr))] overflow-hidden">
              {achievements.map((item, index) => (
                <div
                  key={item.id || index}
                  className="min-w-0 px-3 py-7 text-center sm:py-8"
                >
                  <p className="text-2xl sm:text-3xl font-bold leading-tight">
                    {item.value}
                  </p>

                  <h3 className="mt-1 text-[10px] sm:text-xs leading-tight text-white/85">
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
        <section id="courses" className="scroll-mt-20 py-20 lg:py-28">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            <SectionHeading
              eyebrow="Academic opportunities"
              title="Explore Our Programmes"
              description={`Discover the academic programmes offered by ${college.name}.`}
            />

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course, index) => (
                <div
                  key={course.id || index}
                  className="group border border-slate-200 rounded-2xl p-7 hover:border-[#2D59B2] hover:shadow-xl transition duration-300"
                >
                  <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center group-hover:bg-[#2D59B2] transition">
                    <BookOpen
                      size={27}
                      className="text-[#2D59B2] group-hover:text-white transition"
                    />
                  </div>

                  <h3 className="text-xl font-bold mt-6">
                    {course.name || course.title}
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    {course.level || course.description || "Academic Programme"}
                  </p>

                  {course.duration && (
                    <p className="text-sm text-slate-500 mt-3">
                      Duration: {course.duration}
                    </p>
                  )}

                  <div className="flex items-center gap-2 text-[#2D59B2] font-semibold text-sm mt-6">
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
          CAMPUS STORY / EVENTS & VIDEOS
      ========================================================== */}

      <section id="events" className="scroll-mt-20 bg-white">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 pt-16 sm:pt-20 lg:pt-24">
          <div className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#f6f9ff_0%,#ffffff_48%,#fff5fa_100%)] border border-slate-200 px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
            <div className="absolute -right-24 -top-24 w-64 h-64 rounded-full bg-[#2D59B2]/8 blur-3xl" />
            <div className="absolute -left-20 -bottom-24 w-64 h-64 rounded-full bg-[#ec0878]/8 blur-3xl" />

            <div className="relative grid lg:grid-cols-[1fr_auto] items-end gap-8">
              <div className="max-w-3xl">
                <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#2D59B2]">
                  Beyond the classroom
                </p>
                <h2 className="mt-3 text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.05]">
                  A campus full of moments worth remembering.
                </h2>
                <p className="mt-5 max-w-2xl text-sm sm:text-base leading-7 text-slate-500">
                  Explore the events, people, performances, competitions and everyday
                  experiences that give {college.name} its energy and community.
                </p>
              </div>

              <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
                <span className="w-2 h-2 rounded-full bg-[#ec0878]" />
                Updated by the college
              </div>
            </div>
          </div>
        </div>

        {videos.length > 0 && (
          <VideoShowcase videos={videos} collegeName={college.name} />
        )}

        {upcomingEvents.length > 0 && (
          <EventMarquee
            title="Upcoming Events"
            eyebrow="Save the date"
            events={upcomingEvents}
            direction="left"
            accent="blue"
          />
        )}

        {pastEvents.length > 0 && (
          <EventMarquee
            title="Recent & Past Events"
            eyebrow="Moments from campus"
            events={pastEvents}
            direction="right"
            accent="pink"
          />
        )}
      </section>

      {/* ==========================================================
          GALLERY COLLAGE
      ========================================================== */}

      <section
        id="gallery"
        className="scroll-mt-20 py-16 sm:py-20 lg:py-28 bg-[#f7f9fc]"
      >
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#2D59B2]">
                Campus visual story
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900">
                See campus life in motion.
              </h2>
              <p className="mt-4 text-slate-500 leading-7">
                Browse a living collage of student life, arts, sports, celebrations,
                clubs and campus experiences.
              </p>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className={`shrink-0 px-4 py-2.5 rounded-full text-xs font-bold transition ${
                  activeCategory === "All"
                    ? "bg-[#2D59B2] text-white shadow-md"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-[#2D59B2] hover:text-[#2D59B2]"
                }`}
              >
                All
              </button>

              {categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => setActiveCategory(String(category.id))}
                  className={`shrink-0 px-4 py-2.5 rounded-full text-xs font-bold transition ${
                    activeCategory === String(category.id)
                      ? "bg-[#2D59B2] text-white shadow-md"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-[#2D59B2] hover:text-[#2D59B2]"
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
            <div className="bg-white border border-slate-200 rounded-2xl py-16 text-center">
              <ImageIcon size={42} className="mx-auto text-slate-300" />
              <h3 className="font-bold text-lg mt-4">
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
              <p className="text-sm text-slate-500 mt-2">
                Images uploaded by the college manager will appear here.
              </p>
            </div>
          )}

          {events.length > 0 && (
            <div className="mt-14 sm:mt-18">
              <div className="flex items-end justify-between gap-5 mb-7">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#ec0878]">
                    Event archive
                  </p>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">
                    All Event Moments
                  </h3>
                </div>
                <p className="hidden sm:block text-sm text-slate-400">
                  {events.length} event{events.length === 1 ? "" : "s"}
                </p>
              </div>

              <EventCollage events={events} />
            </div>
          )}
        </div>
      </section>

      {/* ==========================================================
          FOOTER
      ========================================================== */}

      <footer id="footer" className="bg-white text-slate-800 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-14 lg:py-16">
          <div className="grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] gap-12 lg:gap-6">
            {/* ====================================================
                LEFT: LOGO, DESCRIPTION, SOCIAL
            ==================================================== */}

            <div className="max-w-xl">
              {college.logo ? (
                <img
                  src={college.logo}
                  alt={`${college.name} logo`}
                  className="h-20 sm:h-24 w-auto max-w-full object-contain object-left"
                />
              ) : (
                <h2 className="text-3xl sm:text-4xl font-bold tracking-wide text-slate-900">
                  {college.name}
                </h2>
              )}

              {hasSocialLinks && (
                <div className="flex flex-wrap items-center gap-3 mt-8">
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

            <div className="grid sm:grid-cols-[minmax(0,320px)_auto] gap-6">
              <div>
                <h3 className="text-xl font-semibold text-[#2D59B2]">
                  Find us
                </h3>

                <div className="mt-7 space-y-7">
                  {/* ADDRESS */}

                  {footer.address && (
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                        <MapPin size={20} className="text-[#2D59B2]" />
                      </div>

                      <p className="text-slate-700 leading-8 pt-1 whitespace-pre-line">
                        {footer.address}
                      </p>
                    </div>
                  )}

                  {/* PHONES */}

                  {footer.phones.length > 0 && (
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                        <Phone size={20} className="text-[#2D59B2]" />
                      </div>

                      <div className="pt-1 flex flex-col">
                        {footer.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="text-slate-700 leading-9 hover:text-[#2D59B2] transition"
                          >
                            {phone}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* EMAILS */}

                  {footer.emails.length > 0 && (
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                        <Mail size={20} className="text-[#2D59B2]" />
                      </div>

                      <div className="pt-1 flex flex-col">
                        {footer.emails.map((email) => (
                          <a
                            key={email}
                            href={`mailto:${email}`}
                            className="text-slate-700 leading-9 break-all hover:text-[#2D59B2] transition"
                          >
                            {email}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* WEBSITE */}

                  {footer.website && (
                    <div className="flex items-start gap-5">
                      <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                        <Globe size={20} className="text-[#2D59B2]" />
                      </div>

                      <a
                        href={footer.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-700 leading-8 pt-1 break-all hover:text-[#2D59B2] transition"
                      >
                        {footer.website
                          .replace(/^https?:\/\//, "")
                          .replace(/\/$/, "")}
                      </a>
                    </div>
                  )}

                  {/* NO CONTACT INFORMATION */}

                  {!hasContactDetails && (
                    <p className="text-slate-500 leading-7">
                      Contact information will be updated soon.
                    </p>
                  )}
                </div>
              </div>

              <nav aria-label="Footer navigation">
                <h3 className="text-xl font-semibold text-[#2D59B2]">
                  Explore
                </h3>

                <div className="mt-7 flex flex-col items-start gap-4">
                  {[
                    ["Home", "#home"],
                    ["About", "#about"],
                    videos.length > 0 ? ["Videos", "#videos"] : null,
                    events.length > 0 ? ["Events", "#events"] : null,
                    ["Gallery", "#gallery"],
                  ].filter(Boolean).map(([label, href]) => (
                    <a
                      key={label}
                      href={href}
                      className="text-slate-700 hover:text-[#2D59B2] transition"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              </nav>
            </div>
          </div>

          {/* ======================================================
              COPYRIGHT
          ====================================================== */}

          <div className="border-t border-slate-200 mt-14 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} {college.name}. All rights reserved.
            </p>

            <p className="text-sm text-slate-400">Powered by College Catalogue</p>
          </div>
        </div>
      </footer>
    </div>
  );
}