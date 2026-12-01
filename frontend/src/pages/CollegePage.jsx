import React, { useEffect, useMemo, useRef, useState } from "react";

import { useParams, Link } from "react-router-dom";

import {
  MapPin,
  ArrowRight,
  Building2,
  BookOpen,
  Play,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  ExternalLink,
  Phone,
  Mail,
  Globe,
} from "lucide-react";

import { collegeDemoData } from "../data/collegeData";
import EventCollage from "./collage";
import PosterStrip from "./posterstrip";

const API_BASE = "http://127.0.0.1:8000/api";

/* ------------------------------------------------------------------
   GALLERY CONFIGURATION
------------------------------------------------------------------ */

const VIDEO_AUTOPLAY = true;

/* ------------------------------------------------------------------
   FONTS (display + brush accent). Falls back to Impact / cursive offline.
------------------------------------------------------------------ */

const FONT_CSS = `
  @import url("https://fonts.googleapis.com/css2?family=Anton&family=Permanent+Marker&display=swap");
  @import url("https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap");

  .font-display {
    font-family: "Anton", Impact, "Arial Narrow", sans-serif;
    letter-spacing: 0.01em;
  }

  .font-brush {
    font-family: "Permanent Marker", "Segoe Print", cursive;
  }

  .font-status {
    font-family: "Google Sans", Arial, sans-serif;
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
    item.videoUrl ||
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
    categoryId: getGalleryCategoryId(item),
    category:
      getGalleryCategoryName(item) ||
      String(item.category || "").trim(),
    categorySlug:
      getGalleryCategorySlug(item) ||
      normalizeText(getGalleryCategoryName(item)),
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

  ["achievements", "courses", "gallery", "videos"].forEach((key) => {
    if (!Array.isArray(realData?.[key])) {
      merged[key] = demoData?.[key] || [];
    }
  });
  merged.gallery_categories = categories;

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
  const [selectedGalleryCategory, setSelectedGalleryCategory] =
    useState("all");

  useEffect(() => {
    setSelectedGalleryCategory("all");
  }, [slug]);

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

      } catch (error) {
        console.error("College loading error:", error);

        if (!cancelled) {
          setCollege(demoData || null);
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

  const galleryCategories = useMemo(() => {
    const apiCategories = getList(college?.gallery_categories)
      .map(normalizeCategory)
      .filter(
        (category) => category && category.slug !== "posters"
      );

    if (apiCategories.length > 0) {
      return apiCategories;
    }

    const mediaCategories = [...gallery, ...videos]
      .map((item) => ({
        name: item.category || "",
        slug:
          item.categorySlug ||
          normalizeText(item.category || ""),
      }))
      .filter((category) => category.name && category.slug !== "posters");

    return Array.from(
      new Map(
        mediaCategories.map((category) => [
          category.slug,
          category,
        ])
      ).values()
    );
  }, [college, gallery, videos]);

  const filteredCollageImages = useMemo(
    () =>
      gallery.filter((item) => {
        const categorySlug =
          item.categorySlug || normalizeText(item.category || "");
        return (
          categorySlug !== "posters" &&
          (selectedGalleryCategory === "all" ||
            categorySlug === selectedGalleryCategory)
        );
      }),
    [gallery, selectedGalleryCategory]
  );

  const filteredCollageVideos = useMemo(
    () =>
      videos.filter(
        (video) =>
          video.categorySlug !== "posters" &&
          (selectedGalleryCategory === "all" ||
            video.categorySlug === selectedGalleryCategory)
      ),
    [videos, selectedGalleryCategory]
  );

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

  const heroTitle = "This is my";
  const heroDescription =
    college.heroDescription ||
    "Dance, music, sports and friendships. See real campus life before you choose.";

  /* ----------------------------------------------------------------
     PAGE
  ---------------------------------------------------------------- */

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <style>{FONT_CSS}</style>

      {/* ==========================================================
          NAVBAR
      ========================================================== */}

      {/* ==========================================================
          HERO
      ========================================================== */}

      <section
        id="home"
        className="relative isolate flex min-h-[78svh] overflow-hidden bg-slate-950 text-white sm:min-h-[84svh]"
      >
        {college.hero_background_image ? (
          <img
            src={college.hero_background_image}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 -z-20 bg-gradient-to-br from-slate-900 via-slate-950 to-black" />
        )}

        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(2,6,23,0.86)_0%,rgba(2,6,23,0.58)_58%,rgba(2,6,23,0.36)_100%)]" />

        <div className="absolute inset-0 flex items-center justify-center px-5 text-center sm:px-8">
          <div className="w-full max-w-5xl">
            {college.logo && (
              <img
                src={college.logo}
                alt={`${college.name} logo`}
                className="mx-auto mb-5 h-16 w-auto object-contain drop-shadow-lg sm:h-20 lg:h-24"
              />
            )}

            <h1 className="font-display text-[3.25rem] font-black uppercase leading-[0.88] tracking-tight text-white sm:text-7xl lg:text-8xl xl:text-9xl">
              {heroTitle}{" "}
              <span className="text-[#f6b943]">college</span>
            </h1>

            <p className="mx-auto mt-7 max-w-md text-sm font-medium leading-7 text-white/85 sm:text-base">
              {heroDescription}
            </p>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-5 px-5 pb-8 sm:px-8 sm:pb-10">
          <p className="text-base font-black uppercase leading-tight text-white/75 opacity-50 drop-shadow-md sm:text-xl">
            This is <span className="text-[#f6b943]/80">your college</span>.
          </p>

          {college.enquiry_url && (
            <a
              href={college.enquiry_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-full bg-[#f6b943] px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-[#f3aa21]"
            >
              Enquire course
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10">
                <ArrowRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </span>
            </a>
          )}
        </div>
      </section>

      <section
        id="about"
        className="scroll-mt-28 bg-[#eaf3f9] px-5 py-8 sm:px-8 sm:py-10"
      >
        <div className="mx-auto max-w-7xl text-center">
          <h2 className="font-serif text-3xl font-bold text-[#2d59b2] sm:text-6xl">
            About Us
          </h2>
          <p className="mx-auto mt-3 max-w-3xl whitespace-pre-line text-center text-sm leading-5 text-slate-600 sm:text-base sm:leading-6">
            {college.about || "College information will be updated soon."}
          </p>
        </div>
      </section>

      {achievements.length > 0 && (
        <section id="achievements" className="scroll-mt-20 bg-[#0b1c34] py-6 sm:py-8">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-y-6">
              {achievements.map((item, index) => (
                <div key={item.id || index} className="min-w-0 px-2 text-center">
                  <p className="font-status text-3xl font-semibold leading-tight text-white sm:text-4xl">
                    {item.value}
                  </p>
                  <h3 className="font-status mt-2 text-[9px] font-semibold uppercase leading-tight tracking-[0.18em] text-white/60 sm:text-[10px]">
                    {item.title}
                  </h3>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================
          GALLERY COLLAGE
      ========================================================== */}

      <section
        id="gallery"
        className="scroll-mt-20 bg-white py-10 sm:py-14 lg:py-16"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-5 lg:px-6">
          <div
            className="mb-5 flex flex-wrap items-center gap-2"
            aria-label="Filter gallery by category"
          >
            <span className="mr-1 text-sm font-semibold text-slate-600">
              Category
            </span>
            {[
              { slug: "all", name: "All" },
              ...galleryCategories,
            ].map((category) => (
              <button
                key={category.slug}
                type="button"
                aria-pressed={selectedGalleryCategory === category.slug}
                onClick={() =>
                  setSelectedGalleryCategory(category.slug)
                }
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selectedGalleryCategory === category.slug
                    ? "bg-[#0f766e] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          <EventCollage
            images={filteredCollageImages
              .filter((item) => item.image)
              .map((item) => ({
                src: item.image,
                title: item.description || item.title,
                category: item.category,
              }))}
            videos={filteredCollageVideos}
          />
        </div>
      </section>

      <PosterStrip
        posters={gallery
          .filter((item) => item.categorySlug === "posters")
          .map((item) => ({
            src: item?.image,
            alt: item?.description || `${college.name} poster`,
          }))
          .filter((item) => item.src)}
        college={college.name}
      />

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
        className="border-t border-slate-200 bg-white text-slate-800"
      >
        <div className="max-w-7xl mx-auto px-5 py-9 lg:px-8 lg:py-11">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            {/* ====================================================
                LEFT: LOGO, TAGLINE, SOCIAL
            ==================================================== */}

            <div className="max-w-xl">
              {college.logo && (
                <img
                  src={college.logo}
                  alt={`${college.name} logo`}
                  className="h-14 w-auto max-w-full object-contain object-left sm:h-16"
                />
              )}

              <p className="mt-4 font-serif text-3xl italic text-slate-600 sm:text-4xl">
                Shape your future at
              </p>

              <p className="mt-1 font-display uppercase text-3xl text-slate-900 sm:text-4xl">
                {college.name}
              </p>

              {hasSocialLinks && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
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

            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
              <div className="min-w-0 max-w-md">
                <h3 className="font-display uppercase text-2xl text-[#0f766e]">
                  Find us
                </h3>

                <div className="mt-5 space-y-4">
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

              <nav aria-label="Footer navigation" className="shrink-0">
                <h3 className="font-display uppercase text-2xl text-[#0f766e]">
                  Explore
                </h3>

                <div className="mt-5 flex flex-col items-start gap-2.5">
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

          <div className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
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