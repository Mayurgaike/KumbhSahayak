import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function getPhotoUrl(src, token) {
  if (!src) return null;
  if (src.startsWith("data:") || src.startsWith("blob:")) return src;

  const fullUrl = src.startsWith("http")
    ? src
    : `${API_BASE_URL}${src.startsWith("/") ? "" : "/"}${src}`;

  if (token && fullUrl.includes("/api/photos/") && !fullUrl.includes("token=")) {
    const separator = fullUrl.includes("?") ? "&" : "?";
    return `${fullUrl}${separator}token=${encodeURIComponent(token)}`;
  }

  return fullUrl;
}
