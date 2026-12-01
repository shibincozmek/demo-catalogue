
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Building2,
  Award,
  Images,
  LogOut,
  GraduationCap,
  MapPin,
  Plus,
  Trash2,
  Upload,
  Eye,
  Save,
  X,
  LayoutDashboard,
  ImagePlus,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Globe,
  MapPinned,
} from "lucide-react";

import { cmApi } from "../api/cmApi";

const emptyAchievement = {
  title: "",
  value: "",
  description: "",
};

const emptyFooter = {
  full_address: "",
  contact_number: "",
  contact_email: "",
  website: "",
  instagram_url: "",
  facebook_url: "",
  twitter_url: "",
  linkedin_url: "",
};

const isPostersCategory = (category) =>
  category?.slug?.toLowerCase() === "posters" ||
  category?.name?.trim().toLowerCase() === "posters";

const CMDashboard = () => {
  const navigate = useNavigate();

  // ==========================================
  // STATES
  // ==========================================

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [activeSection, setActiveSection] = useState("overview");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ABOUT
  const [about, setAbout] = useState("");
  const [enquiryUrl, setEnquiryUrl] = useState("");

  // HERO BACKGROUND IMAGE
  const [heroImage, setHeroImage] = useState(null);
  const [heroPreview, setHeroPreview] = useState("");

  // ACHIEVEMENTS
  const [achievements, setAchievements] = useState([]);
  const [achievementForm, setAchievementForm] =
    useState(emptyAchievement);
  const [showAchievementForm, setShowAchievementForm] =
    useState(false);

  // GALLERY
  const [gallery, setGallery] = useState([]);
  const [galleryVideos, setGalleryVideos] = useState([]);
  const [galleryCategories, setGalleryCategories] = useState([]);

  const [galleryFilter, setGalleryFilter] = useState("All");
  const [galleryMediaType, setGalleryMediaType] = useState("image");
  const [galleryCategory, setGalleryCategory] = useState("");
  const [newGalleryCategory, setNewGalleryCategory] = useState("");
  const [creatingGalleryCategory, setCreatingGalleryCategory] =
    useState(false);
  const [galleryDescription, setGalleryDescription] = useState("");

  // FOOTER
  const [footer, setFooter] = useState(emptyFooter);

  // ==========================================
  // MESSAGE HELPERS
  // ==========================================

  const clearMessages = () => {
    setActionError("");
    setSuccessMessage("");
  };

  // ==========================================
  // LOAD DASHBOARD DATA
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);

        const [
          profileData,
          achievementData,
          galleryData,
          galleryVideoData,
          categoryData,
          footerData,
        ] = await Promise.all([
          cmApi.getProfile(),
          cmApi.getAchievements(),
          cmApi.getGallery(),
          cmApi.getGalleryVideos(),
          cmApi.getCategories(),
          cmApi.getFooter(),
        ]);

        if (cancelled) return;

        setProfile(profileData);

        setAbout(profileData.college?.about || "");
        setEnquiryUrl(profileData.college?.enquiry_url || "");

        // Load current hero background image
        setHeroPreview(
          profileData.college?.hero_background_image || ""
        );

        setHeroImage(null);

        setAchievements(
          Array.isArray(achievementData)
            ? achievementData
            : []
        );

        const categories = Array.isArray(categoryData)
          ? categoryData
          : [];

        setGalleryCategories(categories);

        const firstGalleryCategory = categories.find(
          (category) => !isPostersCategory(category)
        );
        if (firstGalleryCategory) {
          setGalleryCategory(String(firstGalleryCategory.id));
        } else {
          setGalleryCategory("");
        }

        setGallery(
          (Array.isArray(galleryData) ? galleryData : []).map(
            (item) => ({
              id: item.id,
              title: item.title || "Gallery Image",
              category: item.category_name || "Campus",
              categorySlug: item.category_slug || "",
              categoryId: item.category,
              preview: item.image,
              description: item.description || "",
            })
          )
        );

        setGalleryVideos(
          (Array.isArray(galleryVideoData) ? galleryVideoData : []).map(
            (item) => ({
              id: item.id,
              title: item.title || "Gallery Video",
              category: item.category_name || "Campus",
              categorySlug: item.category_slug || "",
              categoryId: item.category,
              videoUrl: item.video_url,
              poster: item.poster || "",
              description: item.description || "",
            })
          )
        );

        // Footer API returns { message, footer: {...} }
        const footerDetails = footerData?.footer || footerData;

        setFooter({
          ...emptyFooter,
          ...(footerDetails || {}),
        });
      } catch (error) {
        console.error("Dashboard loading error:", error);

        if (cancelled) return;

        cmApi.logout();
        navigate("/cm/login", { replace: true });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    cmApi.logout();
    navigate("/cm/login", { replace: true });
  };

  // ==========================================
  // HERO IMAGE SELECTION
  // ==========================================

  const handleHeroImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    clearMessages();

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setActionError(
        "Please select a JPG, PNG or WebP image."
      );
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setActionError(
        "Hero background image must be smaller than 5 MB."
      );
      e.target.value = "";
      return;
    }

    setHeroImage(file);
    setHeroPreview(URL.createObjectURL(file));

    // Allow selecting the same file again
    e.target.value = "";
  };

  // ==========================================
  // CANCEL HERO IMAGE SELECTION
  // ==========================================

  const handleCancelHeroImage = () => {
    setHeroImage(null);

    setHeroPreview(
      profile?.college?.hero_background_image || ""
    );
  };

  // ==========================================
  // SAVE ABOUT AND HERO IMAGE
  // ==========================================

  const handleSaveAbout = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      clearMessages();

      const formData = new FormData();

      formData.append("about", about);
      formData.append("enquiry_url", enquiryUrl.trim());

      if (heroImage) {
        formData.append(
          "hero_background_image",
          heroImage
        );
      }

      const response = await cmApi.updateCollege(formData);

      if (response.college) {
        setProfile((previous) => ({
          ...previous,
          college: {
            ...previous.college,
            ...response.college,
          },
        }));

        setHeroPreview(
          response.college.hero_background_image ||
            profile?.college?.hero_background_image ||
            ""
        );
      }

      setHeroImage(null);

      setSuccessMessage(
        "College information saved successfully."
      );
    } catch (error) {
      console.error("College information save error:", error);

      setActionError(
        error.message || "Unable to save college information."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // FOOTER FIELD HANDLER
  // ==========================================

  const handleFooterChange = (e) => {
    const { name, value } = e.target;

    setFooter((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================
  // SAVE FOOTER
  // ==========================================

  const handleSaveFooter = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      clearMessages();

      const response = await cmApi.updateFooter(footer);

      const updatedFooter = response?.footer || response;

      setFooter({
        ...emptyFooter,
        ...updatedFooter,
      });

      setSuccessMessage(
        "Footer information saved successfully."
      );
    } catch (error) {
      console.error("Footer save error:", error);

      setActionError(
        error.message || "Unable to save footer information."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ADD ACHIEVEMENT
  // ==========================================

  const handleAddAchievement = async (e) => {
    e.preventDefault();

    if (
      !achievementForm.title.trim() ||
      !achievementForm.value.trim()
    ) {
      setActionError(
        "Achievement title and value are required."
      );
      return;
    }

    try {
      setSaving(true);
      clearMessages();

      const savedAchievement =
        await cmApi.createAchievement({
          title: achievementForm.title.trim(),
          value: achievementForm.value.trim(),
          description: achievementForm.description.trim(),
        });

      setAchievements((previous) => [
        ...previous,
        savedAchievement,
      ]);

      setAchievementForm(emptyAchievement);
      setShowAchievementForm(false);

      setSuccessMessage(
        "Achievement saved successfully."
      );
    } catch (error) {
      console.error("Achievement save error:", error);

      setActionError(
        error.message || "Unable to save achievement."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE ACHIEVEMENT
  // ==========================================

  const handleDeleteAchievement = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this achievement?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      clearMessages();

      await cmApi.deleteAchievement(id);

      setAchievements((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccessMessage(
        "Achievement deleted successfully."
      );
    } catch (error) {
      console.error("Achievement delete error:", error);

      setActionError(
        error.message || "Unable to delete achievement."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // UPLOAD GALLERY IMAGE WITH DESCRIPTION
  // ==========================================

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    if (!galleryCategory) {
      setActionError("Please select a gallery category.");
      e.target.value = "";
      return;
    }

    if (files.some((file) => !file.type.startsWith("image/"))) {
      setActionError("Please select valid image files only.");
      e.target.value = "";
      return;
    }

    try {
      setSaving(true);
      clearMessages();

      const formData = new FormData();

      files.forEach((file) => {
        formData.append("images", file);
      });
      formData.append("category", galleryCategory);
      formData.append("description", galleryDescription.trim());

      const response = await cmApi.uploadGalleryImage(formData);
      if (
        !Array.isArray(response.gallery) ||
        response.gallery.length !== files.length
      ) {
        throw new Error("The server did not return all uploaded images.");
      }

      const savedImages = response.gallery;

      const selectedCategory = galleryCategories.find(
        (item) =>
          String(item.id) === String(galleryCategory)
      );

      setGallery((previous) => [
        ...previous,
        ...savedImages.map((savedImage, index) => ({
          id: savedImage.id,
          title: savedImage.title || files[index]?.name || "Gallery Image",
          category:
            savedImage.category_name ||
            selectedCategory?.name ||
            "Campus",
          categorySlug:
            savedImage.category_slug ||
            selectedCategory?.slug ||
            "",
          categoryId: savedImage.category,
          preview: savedImage.image,
          description: savedImage.description || "",
        })),
      ]);

      setGalleryDescription("");

      setSuccessMessage(
        `${savedImages.length} image${
          savedImages.length === 1 ? "" : "s"
        } uploaded successfully.`
      );
    } catch (error) {
      console.error("Gallery upload error:", error);

      setActionError(
        error.message || "Unable to upload gallery image."
      );
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  };

  const handleGalleryVideoUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!/\.(mp4|m4v|mov|webm|ogv|ogg)$/i.test(file.name)) {
      setActionError(
        "Please select an MP4, M4V, MOV, WebM, OGV or OGG video."
      );
      e.target.value = "";
      return;
    }

    if (!galleryCategory) {
      setActionError("Please select a gallery category.");
      e.target.value = "";
      return;
    }

    try {
      setSaving(true);
      clearMessages();

      const formData = new FormData();
      formData.append("video", file);
      formData.append("category", galleryCategory);
      formData.append("description", galleryDescription.trim());

      const response = await cmApi.uploadGalleryVideo(formData);
      const savedVideo = response.video;

      if (!savedVideo?.video_url) {
        throw new Error("The server did not return the uploaded video.");
      }

      const selectedCategory = galleryCategories.find(
        (item) =>
          String(item.id) === String(galleryCategory)
      );

      setGalleryVideos((previous) => [
        ...previous,
        {
          id: savedVideo.id,
          title: savedVideo.title || file.name,
          category:
            savedVideo.category_name ||
            selectedCategory?.name ||
            "Campus",
          categorySlug:
            savedVideo.category_slug ||
            selectedCategory?.slug ||
            "",
          categoryId: savedVideo.category,
          videoUrl: savedVideo.video_url,
          poster: savedVideo.poster || "",
          description: savedVideo.description || "",
        },
      ]);

      setGalleryDescription("");
      setSuccessMessage("Video uploaded successfully.");
    } catch (error) {
      console.error("Gallery video upload error:", error);
      setActionError(error.message || "Unable to upload gallery video.");
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  };

  const handleCreateGalleryCategory = async (e) => {
    e.preventDefault();

    const name = newGalleryCategory.trim();

    if (!name) {
      setActionError("Please enter a category name.");
      return;
    }

    try {
      setCreatingGalleryCategory(true);
      clearMessages();

      const response = await cmApi.createCategory({ name });
      const category = response.category;

      if (!category?.id) {
        throw new Error("The category could not be created.");
      }

      setGalleryCategories((previous) => {
        const existing = previous.some(
          (item) => String(item.id) === String(category.id)
        );

        return existing
          ? previous
          : [...previous, category];
      });
      setGalleryCategory(String(category.id));
      setNewGalleryCategory("");
      setSuccessMessage(response.message || "Category added successfully.");
    } catch (error) {
      console.error("Gallery category creation error:", error);
      setActionError(error.message || "Unable to create the category.");
    } finally {
      setCreatingGalleryCategory(false);
    }
  };

  // ==========================================
  // DELETE GALLERY IMAGE
  // ==========================================

  const handleDeleteImage = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this image?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      clearMessages();

      await cmApi.deleteGalleryImage(id);

      setGallery((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccessMessage(
        "Gallery image deleted successfully."
      );
    } catch (error) {
      console.error("Gallery delete error:", error);

      setActionError(
        error.message || "Unable to delete gallery image."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteVideo = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this video?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      clearMessages();

      await cmApi.deleteGalleryVideo(id);

      setGalleryVideos((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccessMessage("Gallery video deleted successfully.");
    } catch (error) {
      console.error("Gallery video delete error:", error);
      setActionError(error.message || "Unable to delete gallery video.");
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // FILTER GALLERY
  // ==========================================

  const filteredGallery = useMemo(() => {
    if (activeSection === "posters") {
      return gallery.filter((image) =>
        isPostersCategory({
          name: image.category,
          slug: image.categorySlug,
        })
      );
    }

    const mediaItems =
      galleryMediaType === "video" ? galleryVideos : gallery;
    const galleryItems = mediaItems.filter(
      (item) =>
        !isPostersCategory({
          name: item.category,
          slug: item.categorySlug,
        })
    );
    if (galleryFilter === "All") return galleryItems;

    return galleryItems.filter(
      (item) => item.category === galleryFilter
    );
  }, [
    activeSection,
    gallery,
    galleryFilter,
    galleryMediaType,
    galleryVideos,
  ]);

  // ==========================================
  // SIDEBAR SECTIONS
  // ==========================================

  const sections = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "about",
      label: "About Us",
      icon: Building2,
    },
    {
      id: "achievements",
      label: "Achievements",
      icon: Award,
    },
    {
      id: "gallery",
      label: "Gallery",
      icon: Images,
    },
    {
      id: "posters",
      label: "Posters",
      icon: ImagePlus,
    },
    {
      id: "footer",
      label: "Footer Management",
      icon: Globe,
    },
  ];

  const sectionTitle = {
    overview: "Dashboard Overview",
    about: "About Your College",
    achievements: "College Achievements",
    gallery: "College Gallery",
    posters: "Poster Management",
    footer: "Footer Management",
  };

  // ==========================================
  // REUSABLE FOOTER INPUT
  // ==========================================

  const footerInputClass =
    "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#2D59B2] focus:ring-4 focus:ring-blue-50";

  const footerLabelClass =
    "block text-sm font-semibold text-slate-700 mb-2";

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB]">
        <div className="text-center">
          <Loader2
            size={35}
            className="animate-spin text-[#2D59B2] mx-auto"
          />

          <p className="text-slate-500 mt-4 text-sm">
            Loading college dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!profile?.college) return null;

  const college = profile.college;

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#F5F7FB]">

      {/* HEADER */}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-8 min-h-20 py-2 flex items-center justify-between gap-3">

          <div className="flex items-center gap-3 min-w-0">
            <div className="w-24 h-16 sm:w-40 sm:h-20 shrink-0 flex items-center justify-center overflow-hidden">
              {college.logo ? (
                <img
                  src={college.logo}
                  alt={college.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <GraduationCap
                  size={32}
                  className="text-[#2D59B2]"
                />
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`/college/${college.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex items-center gap-2 text-sm font-medium text-[#2D59B2] hover:underline"
            >
              <Eye size={17} />
              View Website
              <ExternalLink size={14} />
            </a>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 transition text-sm font-medium"
            >
              <LogOut size={17} />

              <span className="hidden sm:block">
                Logout
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row">

        {/* SIDEBAR */}

        <aside className="lg:w-64 shrink-0 bg-white lg:min-h-[calc(100vh-96px)] border-b lg:border-b-0 lg:border-r border-slate-200 p-4 lg:p-5">

          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 px-3 mb-3">
            Management
          </p>

          <nav className="flex lg:flex-col gap-2 overflow-x-auto">
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  onClick={() => {
                    clearMessages();
                    if (section.id === "posters") {
                      const postersCategory = galleryCategories.find(
                        isPostersCategory
                      );
                      setGalleryCategory(
                        postersCategory ? String(postersCategory.id) : ""
                      );
                      setGalleryFilter("Posters");
                    } else if (section.id === "gallery") {
                      const firstGalleryCategory =
                        galleryCategories.find(
                          (category) => !isPostersCategory(category)
                        );
                      setGalleryCategory(
                        firstGalleryCategory
                          ? String(firstGalleryCategory.id)
                          : ""
                      );
                      setGalleryFilter("All");
                    }
                    setActiveSection(section.id);
                  }}
                  className={`flex shrink-0 items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-[#2D59B2] text-white shadow-lg shadow-blue-900/10"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon size={18} />
                  {section.label}
                </button>
              );
            })}
          </nav>

        </aside>

        {/* MAIN CONTENT */}

        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">

          {/* PAGE HEADING */}

          <div className="mb-8">
            <p className="text-xs font-bold tracking-widest text-[#2D59B2] uppercase">
              College Management
            </p>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 mt-2">
              {sectionTitle[activeSection]}
            </h1>

            <p className="text-sm text-slate-500 mt-2">
              Manage and update the information displayed on your college website.
            </p>
          </div>

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-green-50 border border-green-200 text-green-700">
              <CheckCircle2 size={19} className="shrink-0 mt-0.5" />

              <p className="text-sm font-medium">
                {successMessage}
              </p>
            </div>
          )}

          {/* ERROR MESSAGE */}

          {actionError && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
              <AlertCircle size={19} className="shrink-0 mt-0.5" />

              <p className="text-sm whitespace-pre-line">
                {actionError}
              </p>
            </div>
          )}

          {/* =====================================
              OVERVIEW
          ===================================== */}

          {activeSection === "overview" && (
            <div className="space-y-7">

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

                  <div className="flex flex-col items-start gap-2">
                    <div className="w-40 h-28 sm:w-44 sm:h-32 shrink-0 overflow-hidden flex items-center justify-start">
                      {college.logo ? (
                        <img
                          src={college.logo}
                          alt={college.name}
                          className="w-full h-full object-contain object-left"
                        />
                      ) : (
                        <Building2
                          size={48}
                          className="text-slate-400"
                        />
                      )}
                    </div>

                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <MapPin size={14} />
                      {college.location || "Location not added"}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      clearMessages();
                      setActiveSection("about");
                    }}
                    className="px-5 py-2.5 bg-[#2D59B2] text-white rounded-lg text-sm font-semibold hover:bg-[#234990]"
                  >
                    Edit College Details
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                {[
                  {
                    title: "About Us",
                    count: about ? "Added" : "Pending",
                    icon: Building2,
                    section: "about",
                  },
                  {
                    title: "Achievements",
                    count: `${achievements.length} Added`,
                    icon: Award,
                    section: "achievements",
                  },
                  {
                    title: "Gallery Media",
                    count: `${gallery.length + galleryVideos.length} Uploaded`,
                    icon: Images,
                    section: "gallery",
                  },
                  {
                    title: "Footer Details",
                    count: footer.full_address ? "Added" : "Pending",
                    icon: Globe,
                    section: "footer",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.section}
                      onClick={() => {
                        clearMessages();
                        setActiveSection(item.section);
                      }}
                      className="bg-white text-left border border-slate-200 rounded-2xl p-6 hover:border-[#2D59B2] hover:shadow-md transition"
                    >
                      <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2D59B2] flex items-center justify-center">
                        <Icon size={21} />
                      </div>

                      <h3 className="font-bold text-slate-800 mt-5">
                        {item.title}
                      </h3>

                      <p className="text-sm text-slate-500 mt-1">
                        {item.count}
                      </p>
                    </button>
                  );
                })}
              </div>

            </div>
          )}

          {/* =====================================
              ABOUT US + HERO BACKGROUND
          ===================================== */}

          {activeSection === "about" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">

              <div className="mb-7">
                <h2 className="font-bold text-lg text-slate-800">
                  About Your College
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Introduce your institution to students and parents.
                </p>
              </div>

              <form
                className="space-y-6"
                onSubmit={handleSaveAbout}
              >

                {/* COLLEGE INTRODUCTION */}

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    College Introduction
                  </label>

                  <textarea
                    rows={6}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    placeholder="Write about your college, its history and educational approach..."
                    className="w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-[#2D59B2] focus:ring-4 focus:ring-blue-50 resize-y"
                  />

                  <p className="text-xs text-slate-400 mt-2">
                    This content will appear in the About section of your public college website.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Course Enquiry Link
                  </label>
                  <input
                    type="url"
                    value={enquiryUrl}
                    onChange={(e) => setEnquiryUrl(e.target.value)}
                    maxLength={200}
                    placeholder="https://college.edu/admissions"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#2D59B2] focus:ring-4 focus:ring-blue-50"
                  />
                  <p className="mt-2 text-xs text-slate-400">
                    The hero's “Enquire course” button will open this website in a new tab.
                  </p>
                </div>

                {/* HERO BACKGROUND IMAGE */}

                <div className="border-t border-slate-100 pt-7">

                  <div className="mb-5">
                    <div className="flex items-center gap-2">
                      <ImagePlus
                        size={20}
                        className="text-[#2D59B2]"
                      />

                      <h3 className="font-bold text-lg text-slate-800">
                        Hero Background Image
                      </h3>
                    </div>

                    <p className="text-sm text-slate-500 mt-2">
                      Upload the main background image displayed at the top
                      of your public college website.
                    </p>
                  </div>

                  {/* IMAGE PREVIEW */}

                  <div className="relative w-full h-56 sm:h-72 lg:h-80 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">

                    {heroPreview ? (
                      <img
                        src={heroPreview}
                        alt="Hero background preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                        <ImagePlus size={40} />

                        <p className="text-sm mt-3">
                          No hero background image uploaded
                        </p>
                      </div>
                    )}

                    {heroPreview && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                        <p className="text-white text-sm font-medium">
                          {heroImage
                            ? "New image preview"
                            : "Current hero background"}
                        </p>
                      </div>
                    )}

                  </div>

                  {/* IMAGE UPLOAD CONTROLS */}

                  <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">

                    <label
                      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2D59B2] text-white text-sm font-semibold hover:bg-[#234990] cursor-pointer transition ${
                        saving
                          ? "opacity-60 pointer-events-none"
                          : ""
                      }`}
                    >
                      <Upload size={17} />

                      {heroImage
                        ? "Choose Another Image"
                        : "Upload Hero Image"}

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={saving}
                        onChange={handleHeroImageChange}
                      />
                    </label>

                    {heroImage && (
                      <button
                        type="button"
                        onClick={handleCancelHeroImage}
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                      >
                        <X size={17} />
                        Cancel Selection
                      </button>
                    )}

                  </div>

                  <p className="text-xs text-slate-400 mt-3">
                    Recommended: Use a high-quality landscape image.
                    JPG, PNG or WebP formats are supported. Maximum size: 5 MB.
                  </p>

                  {heroImage && (
                    <p className="text-xs text-green-600 font-medium mt-2">
                      New image selected. Click Save About Information to publish it.
                    </p>
                  )}

                </div>

                {/* SAVE BUTTON */}

                <div className="border-t border-slate-100 pt-6 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-3 bg-[#2D59B2] text-white rounded-lg font-semibold text-sm hover:bg-[#234990] disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {saving
                      ? "Saving..."
                      : "Save About Information"}
                  </button>
                </div>

              </form>
            </div>
          )}

          {/* =====================================
              ACHIEVEMENTS
          ===================================== */}

          {activeSection === "achievements" && (
            <div className="space-y-6">

              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold text-lg text-slate-800">
                    Achievements & Statistics
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Add placement figures, awards and college highlights.
                  </p>
                </div>

                <button
                  onClick={() => {
                    clearMessages();
                    setShowAchievementForm(true);
                  }}
                  className="flex items-center justify-center gap-2 bg-[#2D59B2] text-white px-5 py-3 rounded-lg text-sm font-semibold"
                >
                  <Plus size={18} />
                  Add Achievement
                </button>
              </div>

              {showAchievementForm && (
                <form
                  onSubmit={handleAddAchievement}
                  className="bg-white border border-blue-200 rounded-2xl p-6 space-y-5"
                >

                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">
                      New Achievement
                    </h3>

                    <button
                      type="button"
                      onClick={() => setShowAchievementForm(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                    <div>
                      <label className="block text-sm font-semibold mb-2">
                        Achievement Title
                      </label>

                      <input
                        required
                        value={achievementForm.title}
                        onChange={(e) =>
                          setAchievementForm((previous) => ({
                            ...previous,
                            title: e.target.value,
                          }))
                        }
                        placeholder="Students Placed"
                        className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#2D59B2]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold mb-2">
                        Value / Statistic
                      </label>

                      <input
                        required
                        value={achievementForm.value}
                        onChange={(e) =>
                          setAchievementForm((previous) => ({
                            ...previous,
                            value: e.target.value,
                          }))
                        }
                        placeholder="1000+"
                        className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#2D59B2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Description
                    </label>

                    <textarea
                      rows={3}
                      value={achievementForm.description}
                      onChange={(e) =>
                        setAchievementForm((previous) => ({
                          ...previous,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Add a short explanation..."
                      className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#2D59B2]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 bg-[#2D59B2] text-white px-6 py-3 rounded-lg text-sm font-semibold disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Plus size={16} />
                      )}

                      {saving ? "Saving..." : "Add Achievement"}
                    </button>
                  </div>
                </form>
              )}

              {achievements.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
                  <Award
                    size={36}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="font-bold text-slate-700 mt-4">
                    No achievements added yet
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    Add your first achievement to display it on your college website.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {achievements.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl p-6 flex items-start justify-between"
                    >
                      <div>
                        <p className="text-2xl font-bold text-[#2D59B2]">
                          {item.value}
                        </p>

                        <h3 className="font-bold mt-2">
                          {item.title}
                        </h3>

                        <p className="text-sm text-slate-500 mt-1">
                          {item.description}
                        </p>
                      </div>

                      <button
                        onClick={() => handleDeleteAchievement(item.id)}
                        disabled={deletingId === item.id}
                        className="text-slate-400 hover:text-red-600 p-2 disabled:opacity-50"
                        aria-label="Delete achievement"
                      >
                        {deletingId === item.id ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =====================================
              GALLERY
          ===================================== */}

          {(activeSection === "gallery" || activeSection === "posters") && (
            <div className="space-y-6">

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">

                <div className="mb-6">
                  <h2 className="font-bold text-lg text-slate-800">
                    {activeSection === "posters"
                      ? "College Posters"
                      : "College Gallery"}
                  </h2>

                  <p className="text-sm text-slate-500 mt-1">
                    {activeSection === "posters"
                      ? "Upload posters to display in the public website's poster strip."
                      : galleryMediaType === "video"
                        ? "Upload category-specific videos for the public gallery collage."
                        : "Upload college photos with individual descriptions."}
                  </p>
                </div>

                {activeSection === "gallery" && (
                  <div className="mb-5 inline-flex rounded-xl bg-slate-100 p-1">
                    {[
                      { value: "image", label: "Photos" },
                      { value: "video", label: "Videos" },
                    ].map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => {
                          setGalleryMediaType(type.value);
                          setGalleryFilter("All");
                        }}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                          galleryMediaType === type.value
                            ? "bg-white text-[#2D59B2] shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                  <div>
                    {activeSection === "posters" ? (
                      <>
                        <label className="block text-sm font-semibold mb-2">
                          Poster Category
                        </label>
                        <div className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm bg-slate-50 text-slate-700">
                          Posters
                        </div>
                        {!galleryCategory && (
                          <p className="text-xs text-red-500 mt-2">
                            Poster uploads are unavailable because the Posters category could not be loaded.
                          </p>
                        )}
                      </>
                    ) : (
                      <>
                        <label className="block text-sm font-semibold mb-2">
                          {galleryMediaType === "video"
                            ? "Select Video Category"
                            : "Select Gallery Category"}
                        </label>

                        <select
                          value={galleryCategory}
                          onChange={(e) =>
                            setGalleryCategory(e.target.value)
                          }
                          className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm bg-white outline-none focus:border-[#2D59B2]"
                        >
                          <option value="">
                            Select Category
                          </option>

                          {galleryCategories
                            .filter(
                              (category) =>
                                !isPostersCategory(category)
                            )
                            .map((category) => (
                              <option
                                key={category.id}
                                value={category.id}
                              >
                                {category.name}
                              </option>
                            ))}
                        </select>

                        {galleryCategories.length === 0 && (
                          <p className="text-xs text-red-500 mt-2">
                            No gallery categories are available.
                          </p>
                        )}

                        <form
                          onSubmit={handleCreateGalleryCategory}
                          className="mt-4 flex flex-col sm:flex-row gap-2"
                        >
                          <input
                            type="text"
                            value={newGalleryCategory}
                            onChange={(e) =>
                              setNewGalleryCategory(e.target.value)
                            }
                            maxLength={100}
                            placeholder="Add a custom category"
                            aria-label="New gallery category name"
                            className="min-w-0 flex-1 border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#2D59B2]"
                          />

                          <button
                            type="submit"
                            disabled={
                              creatingGalleryCategory ||
                              !newGalleryCategory.trim()
                            }
                            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 disabled:opacity-50"
                          >
                            {creatingGalleryCategory ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Plus size={16} />
                            )}
                            {creatingGalleryCategory
                              ? "Adding..."
                              : "Add Category"}
                          </button>
                        </form>

                        <p className="text-xs text-slate-400 mt-2">
                          Custom categories appear only on this college's website.
                        </p>
                      </>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Short Description
                    </label>

                    <input
                      type="text"
                      value={galleryDescription}
                      onChange={(e) =>
                        setGalleryDescription(e.target.value)
                      }
                      placeholder="Example: State First"
                      maxLength={100}
                      className="w-full border border-slate-200 rounded-lg px-4 py-3 text-sm outline-none focus:border-[#2D59B2]"
                    />

                    <p className="text-xs text-slate-400 mt-2">
                      Maximum 100 characters. Example: State First, University Champions.
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    className={`w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#2D59B2] text-white text-sm font-semibold hover:bg-[#234990] ${
                      saving || !galleryCategory
                        ? "opacity-60 pointer-events-none"
                        : ""
                    }`}
                  >
                    {saving ? (
                      <Loader2
                        size={18}
                        className="animate-spin"
                      />
                    ) : (
                      <Upload size={18} />
                    )}

                    {saving
                      ? "Uploading..."
                      : activeSection === "posters"
                        ? "Select & Upload Posters"
                        : galleryMediaType === "video"
                          ? "Select & Upload Video"
                          : "Select & Upload Images"}

                    <input
                      type="file"
                      accept={
                        activeSection === "posters" ||
                        galleryMediaType === "image"
                          ? "image/*"
                          : "video/mp4,video/x-m4v,video/quicktime,video/webm,video/ogg,.ogv"
                      }
                      multiple={
                        activeSection === "posters" ||
                        galleryMediaType === "image"
                      }
                      disabled={saving || !galleryCategory}
                      className="hidden"
                      onChange={
                        activeSection !== "posters" &&
                        galleryMediaType === "video"
                          ? handleGalleryVideoUpload
                          : handleGalleryUpload
                      }
                    />
                  </label>
                </div>

                <div className="mt-5 bg-blue-50 rounded-xl p-4 flex gap-3">
                  <ImagePlus
                    size={20}
                    className="text-[#2D59B2] shrink-0"
                  />

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeSection === "gallery" &&
                    galleryMediaType === "video"
                      ? "Select a category, add a description and choose one video. It will appear in the featured collage video for that category."
                      : "Select a category, enter one description and choose one or more images. The description will be applied to every selected image and appear on the public college website."}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

                  <div>
                    <h3 className="font-bold text-slate-800">
                      {activeSection === "posters"
                        ? "Uploaded Posters"
                        : galleryMediaType === "video"
                          ? "Uploaded Videos"
                          : "Uploaded Images"}
                    </h3>

                    <p className="text-xs text-slate-500 mt-1">
                      {filteredGallery.length} saved{" "}
                      {galleryMediaType === "video" &&
                      activeSection !== "posters"
                        ? "videos"
                        : "images"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(activeSection === "posters"
                      ? ["Posters"]
                      : [
                          "All",
                          ...galleryCategories
                            .filter(
                              (category) =>
                                !isPostersCategory(category)
                            )
                            .map((category) => category.name),
                        ]
                    ).map((category) => (
                      <button
                        key={category}
                        onClick={() =>
                          setGalleryFilter(category)
                        }
                        className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                          galleryFilter === category
                            ? "bg-[#2D59B2] text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredGallery.length === 0 ? (
                  <div className="border border-dashed border-slate-300 rounded-xl py-16 text-center">
                    <Images
                      size={38}
                      className="mx-auto text-slate-300"
                    />

                    <h3 className="font-bold text-slate-700 mt-4">
                      {galleryMediaType === "video" &&
                      activeSection !== "posters"
                        ? "No videos in this category"
                        : "No images in this category"}
                    </h3>

                    <p className="text-sm text-slate-500 mt-2">
                      {activeSection === "posters"
                        ? "Upload posters to populate the public poster strip."
                        : galleryMediaType === "video"
                          ? "Upload videos to feature campus moments in the collage."
                          : "Upload images to start building your gallery."}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">

                    {filteredGallery.map((image) => (
                      <div
                        key={image.id}
                        className={`relative group rounded-xl overflow-hidden bg-slate-100 ${
                          galleryMediaType === "video" &&
                          activeSection !== "posters"
                            ? "aspect-video"
                            : "aspect-square"
                        }`}
                      >
                        {galleryMediaType === "video" &&
                        activeSection !== "posters" ? (
                          <video
                            src={image.videoUrl}
                            poster={image.poster || undefined}
                            controls
                            preload="metadata"
                            className="w-full h-full object-contain bg-black"
                          />
                        ) : (
                          <img
                            src={image.preview}
                            alt={image.description || image.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        )}

                        <div
                          className={`absolute inset-0 flex flex-col justify-end p-3 pointer-events-none ${
                            galleryMediaType === "video" &&
                            activeSection !== "posters"
                              ? "bg-gradient-to-t from-black/80 via-transparent to-transparent"
                              : "bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          }`}
                        >

                          <p className="text-white/75 text-[10px] font-bold uppercase tracking-wider">
                            {image.category}
                          </p>

                          <p className="text-white text-xs font-semibold truncate mt-1">
                            {image.description || image.title}
                          </p>

                          <button
                            onClick={() =>
                              galleryMediaType === "video" &&
                              activeSection !== "posters"
                                ? handleDeleteVideo(image.id)
                                : handleDeleteImage(image.id)
                            }
                            disabled={deletingId === image.id}
                            className="pointer-events-auto absolute top-2 right-2 bg-white text-red-600 p-2 rounded-lg shadow disabled:opacity-50"
                            aria-label={
                              galleryMediaType === "video" &&
                              activeSection !== "posters"
                                ? "Delete video"
                                : "Delete image"
                            }
                          >
                            {deletingId === image.id ? (
                              <Loader2
                                size={15}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =====================================
              FOOTER MANAGEMENT
          ===================================== */}

          {activeSection === "footer" && (
            <div className="space-y-6">

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">

                <div className="mb-7">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2D59B2] flex items-center justify-center mb-4">
                    <Globe size={23} />
                  </div>

                  <h2 className="font-bold text-lg text-slate-800">
                    College Footer Information
                  </h2>

                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Manage the contact information and social media links
                    displayed in the footer of your public college website.
                  </p>
                </div>

                <form
                  onSubmit={handleSaveFooter}
                  className="space-y-8"
                >

                  {/* CONTACT INFORMATION */}

                  <section>
                    <div className="flex items-center gap-2 mb-5">
                      <MapPinned
                        size={19}
                        className="text-[#2D59B2]"
                      />

                      <h3 className="font-bold text-slate-800">
                        Contact Information
                      </h3>
                    </div>

                    <div className="space-y-5">

                      <div>
                        <label className={footerLabelClass}>
                          Full College Address
                        </label>

                        <textarea
                          name="full_address"
                          rows={3}
                          value={footer.full_address}
                          onChange={handleFooterChange}
                          placeholder="Enter your complete college address..."
                          className={footerInputClass + " resize-y"}
                        />

                        <p className="text-xs text-slate-400 mt-2">
                          Enter the complete postal address, including
                          city, district, state and PIN code.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                        <div>
                          <label className={footerLabelClass}>
                            Contact Number
                          </label>

                          <div className="relative">
                            <Phone
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                              type="tel"
                              name="contact_number"
                              value={footer.contact_number}
                              onChange={handleFooterChange}
                              placeholder="+91 9876543210"
                              className={footerInputClass + " pl-11"}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={footerLabelClass}>
                            Contact Email
                          </label>

                          <div className="relative">
                            <Mail
                              size={17}
                              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                              type="email"
                              name="contact_email"
                              value={footer.contact_email}
                              onChange={handleFooterChange}
                              placeholder="info@college.edu"
                              className={footerInputClass + " pl-11"}
                            />
                          </div>
                        </div>

                      </div>

                      <div>
                        <label className={footerLabelClass}>
                          College Website
                          <span className="text-slate-400 font-normal ml-2">
                            (Optional)
                          </span>
                        </label>

                        <div className="relative">
                          <Globe
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type="url"
                            name="website"
                            value={footer.website}
                            onChange={handleFooterChange}
                            placeholder="https://www.yourcollege.edu"
                            className={footerInputClass + " pl-11"}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  <div className="border-t border-slate-100" />

                  {/* SOCIAL MEDIA */}

                  <section>
                    <div className="flex items-center gap-2 mb-2">
                      <ExternalLink
                        size={19}
                        className="text-[#2D59B2]"
                      />

                      <h3 className="font-bold text-slate-800">
                        Social Media Links
                      </h3>
                    </div>

                    <p className="text-xs text-slate-500 mb-5">
                      Add the full URL of each official college social
                      media profile. Leave fields empty if not available.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                      <div>
                        <label className={footerLabelClass}>
                          Instagram
                        </label>

                        <div className="relative">
                          <Globe
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type="url"
                            name="instagram_url"
                            value={footer.instagram_url}
                            onChange={handleFooterChange}
                            placeholder="https://www.instagram.com/yourcollege/"
                            className={footerInputClass + " pl-11"}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={footerLabelClass}>
                          Facebook
                        </label>

                        <div className="relative">
                          <Globe
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type="url"
                            name="facebook_url"
                            value={footer.facebook_url}
                            onChange={handleFooterChange}
                            placeholder="https://www.facebook.com/yourcollege/"
                            className={footerInputClass + " pl-11"}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={footerLabelClass}>
                          X / Twitter
                        </label>

                        <div className="relative">
                          <Globe
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type="url"
                            name="twitter_url"
                            value={footer.twitter_url}
                            onChange={handleFooterChange}
                            placeholder="https://x.com/yourcollege"
                            className={footerInputClass + " pl-11"}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={footerLabelClass}>
                          LinkedIn
                        </label>

                        <div className="relative">
                          <Globe
                            size={17}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type="url"
                            name="linkedin_url"
                            value={footer.linkedin_url}
                            onChange={handleFooterChange}
                            placeholder="https://www.linkedin.com/school/yourcollege/"
                            className={footerInputClass + " pl-11"}
                          />
                        </div>
                      </div>

                    </div>
                  </section>

                  {/* SAVE BUTTON */}

                  <div className="border-t border-slate-100 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                    <p className="text-xs text-slate-400">
                      Changes will be reflected in your public college website footer.
                    </p>

                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center justify-center gap-2 px-7 py-3 bg-[#2D59B2] text-white rounded-lg font-semibold text-sm hover:bg-[#234990] transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {saving ? (
                        <Loader2
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <Save size={17} />
                      )}

                      {saving ? "Saving Footer..." : "Save Footer Details"}
                    </button>
                  </div>
                </form>
              </div>

              {/* FOOTER PREVIEW */}

              <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8">
                <p className="text-xs uppercase tracking-widest text-blue-300 font-bold mb-5">
                  Information Preview
                </p>

                <h3 className="text-xl font-bold">
                  {college.name}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-7">

                  <div className="flex items-start gap-3">
                    <MapPin
                      size={18}
                      className="text-blue-300 shrink-0 mt-0.5"
                    />

                    <p className="text-sm text-slate-300">
                      {footer.full_address || "College address not added"}
                    </p>
                  </div>

                  <div className="space-y-3">

                    <div className="flex items-center gap-3">
                      <Phone
                        size={17}
                        className="text-blue-300 shrink-0"
                      />

                      <p className="text-sm text-slate-300">
                        {footer.contact_number || "Contact number not added"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <Mail
                        size={17}
                        className="text-blue-300 shrink-0"
                      />

                      <p className="text-sm text-slate-300 break-all">
                        {footer.contact_email || "Email not added"}
                      </p>
                    </div>

                    {footer.website && (
                      <div className="flex items-center gap-3">
                        <Globe
                          size={17}
                          className="text-blue-300 shrink-0"
                        />

                        <p className="text-sm text-slate-300 break-all">
                          {footer.website}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 mt-7 pt-5 border-t border-white/10">

                  {[
                    {
                      name: "Instagram",
                      url: footer.instagram_url,
                      Icon: Globe,
                    },
                    {
                      name: "Facebook",
                      url: footer.facebook_url,
                      Icon: Globe,
                    },
                    {
                      name: "X / Twitter",
                      url: footer.twitter_url,
                      Icon: Globe,
                    },
                    {
                      name: "LinkedIn",
                      url: footer.linkedin_url,
                      Icon: Globe,
                    },
                  ]
                    .filter((item) => item.url)
                    .map(({ name, url, Icon }) => (
                      <a
                        key={name}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 text-sm text-slate-200 hover:bg-white/20 transition"
                      >
                        <Icon size={16} />
                        {name}
                      </a>
                    ))}

                  {!footer.instagram_url &&
                    !footer.facebook_url &&
                    !footer.twitter_url &&
                    !footer.linkedin_url && (
                      <p className="text-xs text-slate-400">
                        Social media links will appear here once added.
                      </p>
                    )}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default CMDashboard;
