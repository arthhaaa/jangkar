const PHOTO_PATH_KEYS = ["url_foto", "foto_url", "file_url", "url", "file_path", "path_file", "nama_file", "path", "src"] as const;
const PHOTO_LIST_KEYS = ["fotos", "photos", "foto", "foto[]", "foto_laporan", "foto_scan", "foto_dokumentasi", "foto_dokumentasi_survei", "dokumentasi", "dokumentasi_url", "url_dokumentasi", "dokumentasi_survei", "dokumentasi_survei_url", "url_dokumentasi_survei", "foto_hasil", "gambar", "images", "files", "lampiran", "lampiran_foto", "attachments", "data"] as const;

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
    report?.dokumentasi_url,
    report?.url_dokumentasi,
    report?.dokumentasi_survei,
    report?.dokumentasi_survei_url,
    report?.url_dokumentasi_survei,
    report?.foto_dokumentasi,
    report?.foto_dokumentasi_survei,
    report?.foto_hasil,
    report?.gambar,
    report?.images,
    report?.lampiran,
    report?.lampiran_foto,
    report?.attachments,
    report?.file_path,
    report?.url,
  ].flatMap(collectReportPhotoPaths)));
}

export function resolveReportPhotoUrl(value: any, configuredApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1"): string {
  if (value && typeof value === "object") {
    return resolveReportPhotoUrl(value.url_file ?? value.url_foto ?? value.url ?? value.file_url ?? value.path ?? value.file_path ?? value.nama_file ?? value.foto ?? value.dokumentasi, configuredApiUrl);
  }
  if (typeof value !== "string" || !value.trim()) return "";

  const path = value.trim();
  if (/^(https?:|data:|blob:|\/\/)/i.test(path)) return path;

  const apiOrigin = configuredApiUrl.replace(/\/api(?:\/v\d+)?\/?$/i, "").replace(/\/$/, "");
  let normalizedPath = path.replace(/^\/+/, "").replace(/^public\//i, "");
  normalizedPath = normalizedPath.replace(/^storage\/app\/public\//i, "storage/").replace(/^app\/public\//i, "storage/");
  normalizedPath = normalizedPath.replace(/^api(?:\/v\d+)?\/storage\//i, "storage/");
  if (!normalizedPath.startsWith("storage/")) normalizedPath = `storage/${normalizedPath}`;

  return `${apiOrigin}/${normalizedPath}`;
}

export function collectSurveyDocumentationUrls(survey: any): string[] {
  const values = [
    survey?.dokumentasi_url,
    survey?.url_dokumentasi,
    survey?.dokumentasi_survei_url,
    survey?.url_dokumentasi_survei,
    survey?.dokumentasi_survei,
    survey?.foto_dokumentasi_survei,
    survey?.foto_dokumentasi,
    survey?.file_dokumentasi,
    survey?.dokumentasi,
    survey?.foto_url,
    survey?.url_foto,
    survey?.foto,
    survey?.gambar,
    survey?.lampiran,
  ];

  return Array.from(new Set(values.flatMap(collectReportPhotoPaths).map((value) => resolveReportPhotoUrl(value)).filter(Boolean)));
}
