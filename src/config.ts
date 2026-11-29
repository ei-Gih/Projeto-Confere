export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
const uploadLimit = Number(import.meta.env.VITE_MAX_UPLOAD_MB);
export const MAX_UPLOAD_BYTES =
  (Number.isFinite(uploadLimit) && uploadLimit > 0 ? uploadLimit : 10) *
  1024 *
  1024;
export const DEMO_MODE = !API_BASE_URL;
