
import { apiRequest } from "./apiClient";

export const cmApi = {
  login: async (username, password) => {
    const data = await apiRequest("/cm/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });

    localStorage.setItem("cm_token", data.token);
    return data;
  },

  getProfile: () => apiRequest("/cm/me/"),

  getCollege: () => apiRequest("/cm/college/"),

  updateCollege: (data) =>
    apiRequest("/cm/college/", {
      method: "PATCH",
      body:
        data instanceof FormData
          ? data
          : JSON.stringify(data),
    }),

  getFooter: () =>
    apiRequest("/cm/footer/"),

  updateFooter: (data) =>
    apiRequest("/cm/footer/", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getAchievements: () =>
    apiRequest("/cm/achievements/"),

  createAchievement: (data) =>
    apiRequest("/cm/achievements/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteAchievement: (id) =>
    apiRequest(`/cm/achievements/${id}/`, {
      method: "DELETE",
    }),

  getCategories: () =>
    apiRequest("/cm/gallery/categories/"),

  createCategory: (data) =>
    apiRequest("/cm/gallery/categories/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getGallery: () =>
    apiRequest("/cm/gallery/"),

  uploadGalleryImage: (formData) =>
    apiRequest("/cm/gallery/", {
      method: "POST",
      body: formData,
    }),

  deleteGalleryImage: (id) =>
    apiRequest(`/cm/gallery/${id}/`, {
      method: "DELETE",
    }),

  getGalleryVideos: () =>
    apiRequest("/cm/gallery/videos/"),

  uploadGalleryVideo: (formData) =>
    apiRequest("/cm/gallery/videos/", {
      method: "POST",
      body: formData,
    }),

  deleteGalleryVideo: (id) =>
    apiRequest(`/cm/gallery/videos/${id}/`, {
      method: "DELETE",
    }),

  logout: () => {
    localStorage.removeItem("cm_token");
  },
};
