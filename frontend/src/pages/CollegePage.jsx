import React, { useEffect, useMemo, useRef, useState } from "react";

import { useParams, Link } from "react-router-dom";

import {
  GraduationCap,
  MapPin,
  ArrowRight,
  Building2,
  BookOpen,
  Trophy,
  Image as ImageIcon,
  Target,
  Eye,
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

const TILE_COUNT = 21;
const MOBILE_TILE_COUNT = 13;

const FEATURE_TILE =
  "col-span-2 row-span-2 col-start-2 row-start-2 md:col-start-3";

const tileClass = (slot, slots) => {
  if (slots === 1) {
    return "col-span-4 md:col-span-6 aspect-[16/8]";
  }

  if (slot === 0) return FEATURE_TILE;

  return `aspect-square ${
    slot >= MOBILE_TILE_COUNT ? "hidden md:block" : ""
  }`;
};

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

    description:
      footer?.footer_description ||
      `Discover academic opportunities, campus life and the experiences that shape your future at ${
        college?.name || "our college"
      }.`,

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
      className={`group relative overflow-hidden bg-slate-200 ${spanClass} ${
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

      {/* CATEGORY AND DESCRIPTION */}

      <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition duration-300">
        {category && (
          <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
            {category}
          </p>
        )}

        {description && (
          <p className="text-xs sm:text-sm font-semibold text-white mt-1 line-clamp-2">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   COLLAGE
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
        className="grid grid-cols-4 md:grid-cols-6 gap-1.5 sm:gap-2"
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
              src={item.image}
              spanClass={tileClass(slot, slots)}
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
    { id: "gallery", label: "Gallery" },
  ].filter(Boolean);

  const ctaHref = "#footer";
  const heroTitle = college.heroTitle || `Shape Your Future With ${college.name}`;
  const heroTitleParts = heroTitle.split(/(chapter|future)/i);

  /* ----------------------------------------------------------------
     PAGE
  ---------------------------------------------------------------- */

  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* ==========================================================
          NAVBAR
      ========================================================== */}

      <Navbar college={college} links={navLinks} ctaHref={ctaHref} />

      {/* ==========================================================
          HERO
      ========================================================== */}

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
            description="Learn about our institution, our values and the opportunities we provide."
          />

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
            <div>
              <p className="text-slate-600 leading-8 text-lg whitespace-pre-line">
                {college.about || "College information will be updated soon."}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="bg-[#f3f6ff] rounded-2xl p-7">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#2D59B2]">
                  <Eye size={25} />
                </div>

                <h3 className="font-bold text-xl mt-5">Our Vision</h3>

                <p className="text-sm text-slate-600 leading-7 mt-3 whitespace-pre-line">
                  {college.vision || "Our vision will be updated soon."}
                </p>
              </div>

              <div className="bg-[#fff4f8] rounded-2xl p-7">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#e9028c]">
                  <Target size={25} />
                </div>

                <h3 className="font-bold text-xl mt-5">Our Mission</h3>

                <p className="text-sm text-slate-600 leading-7 mt-3 whitespace-pre-line">
                  {college.mission || "Our mission will be updated soon."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================================
          ACHIEVEMENTS
      ========================================================== */}

      {achievements.length > 0 && (
        <section id="achievements" className="scroll-mt-20 py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            <SectionHeading
              eyebrow="Our accomplishments"
              title="Achievements That Inspire"
              description="A reflection of our institution's progress, achievements and commitment to excellence."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {achievements.map((item, index) => (
                <div
                  key={item.id || index}
                  className="bg-white border border-slate-100 rounded-2xl p-7 hover:shadow-xl hover:-translate-y-1 transition duration-300"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                    <Trophy className="text-[#2D59B2]" size={24} />
                  </div>

                  <p className="text-4xl font-bold text-[#2D59B2] mt-7">
                    {item.value}
                  </p>

                  <h3 className="font-bold text-lg mt-3">{item.title}</h3>

                  <p className="text-sm text-slate-500 leading-6 mt-2">
                    {item.description}
                  </p>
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
          GALLERY
      ========================================================== */}

      <section
        id="gallery"
        className="scroll-mt-20 py-20 lg:py-28 bg-slate-50"
      >
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <SectionHeading
            eyebrow="Life on campus"
            title="Campus Life & Gallery"
            description="Explore the activities, celebrations, achievements and experiences that make our campus special."
          />

          {/* CATEGORY FILTER */}

          <div className="flex gap-3 overflow-x-auto pb-3 mb-9">
            <button
              type="button"
              onClick={() => setActiveCategory("All")}
              className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition ${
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
                className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition ${
                  activeCategory === String(category.id)
                    ? "bg-[#2D59B2] text-white shadow-md"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-[#2D59B2] hover:text-[#2D59B2]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* GALLERY COLLAGE */}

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

              <p className="text-slate-600 text-lg leading-8 mt-8 max-w-md whitespace-pre-line">
                {footer.description}
              </p>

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
                    ["Achievements", "#achievements"],
                  ].map(([label, href]) => (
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