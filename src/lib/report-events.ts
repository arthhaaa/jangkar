export const REPORTS_UPDATED_EVENT = "j:reports-updated";
export const REPORTS_UPDATED_STORAGE_KEY = "j:reports-updated-at";

export function notifyReportsUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(REPORTS_UPDATED_EVENT));
  try {
    window.localStorage.setItem(REPORTS_UPDATED_STORAGE_KEY, String(Date.now()));
  } catch { /* In-tab refresh event still works if storage is unavailable. */ }
}
