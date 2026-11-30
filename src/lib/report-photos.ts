const PHOTO_PATH_KEYS = ["url_foto", "foto_url", "file_url", "url", "file_path", "path", "src"] as const;
const PHOTO_LIST_KEYS = ["fotos", "photos", "foto", "foto[]", "foto_laporan", "foto_scan", "dokumentasi", "images", "files", "lampiran", "data"] as const;

export function collectReportPhotoPaths(value: any): string[] {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return [];
    if (text.startsWith("[") || text.startsWith("{")) {
      try {
        const parsed = JSON.parse(text);
        if (parsed !== value) return collectReportPhotoPaths(parsed);
      } catch { /* Treat a non-JSON string as a file path. */ }
    }
    if (/\.pdf(?:\?|$)/i.test(text)) return [];
    return [text];
  }
  if (Array.isArray(value)) return value.flatMap(collectReportPhotoPaths);
  if (!value || typeof value !== "object") return [];
  const mime = String(value.mime_type ?? value.mime ?? value.type ?? "").toLowerCase();
  if (mime.includes("pdf") || mime.startsWith("application/")) return [];

  for (const key of PHOTO_PATH_KEYS) {
    const path = value[key];
    if (typeof path === "string" && path.trim()) return [path.trim()];
  }
  return PHOTO_LIST_KEYS.flatMap((key) => collectReportPhotoPaths(value[key]));
}

export function collectReportPhotos(report: any): string[] {
  return Array.from(new Set([
    report?.fotos,
    report?.photos,
    report?.foto,
    report?.["foto[]"],
    report?.foto_url,
    report?.url_foto,
    report?.foto_laporan,
    report?.foto_scan,
    report?.dokumentasi,
    report?.images,
    report?.lampiran,
  ].flatMap(collectReportPhotoPaths)));
}
