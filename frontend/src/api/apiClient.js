
const API_BASE = "http://127.0.0.1:8000/api";

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("cm_token");

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData
      ? {}
      : { "Content-Type": "application/json" }),

    ...(token
      ? { Authorization: `Token ${token}` }
      : {}),

    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("cm_token");
    }

    const errorMessage =
      typeof data.message === "string"
        ? data.message
        : Object.entries(data)
            .map(([key, value]) => {
              const message = Array.isArray(value)
                ? value.join(", ")
                : typeof value === "string"
                  ? value
                  : JSON.stringify(value);

              return `${key}: ${message}`;
            })
            .join("\n") || `Request failed (${response.status})`;

    throw new Error(errorMessage);
  }

  return data;
};
