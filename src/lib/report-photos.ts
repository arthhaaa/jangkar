const PHOTO_PATH_KEYS = ["url_foto", "foto_url", "file_url", "url", "file_path", "path_file", "nama_file", "path", "src"] as const;
const PHOTO_LIST_KEYS = ["fotos", "photos", "foto", "foto[]", "foto_laporan", "foto_scan", "foto_scan_geolistrik", "foto_survei", "foto_survei_url", "foto_hasil_survei", "foto_hasil_survei_url", "foto_dokumentasi_url", "foto_dokumentasi", "foto_dokumentasi_survei", "dokumentasi", "dokumentasi_url", "url_dokumentasi", "dokumentasi_survei", "dokumentasi_survei_url", "url_dokumentasi_survei", "foto_hasil", "gambar", "images", "files", "file_dokumentasi", "lampiran", "lampiran_foto", "attachments", "data"] as const;

type PhotoRecord = Record<string, unknown>;

function getPhotoDeduplicationKey(value: string, configuredApiUrl: string): string {
  let key = value.trim();
  let hostname = '';
  let apiHostname = '';
  try {
    apiHostname = new URL(configuredApiUrl).hostname;
  } catch { /* Keep path-only deduplication if the configured API URL is invalid. */ }

  if (/^(https?:)?\/\//i.test(key)) {
    try {
      const base = typeof window === 'undefined' ? `https://${apiHostname || 'localhost'}` : window.location.origin;
      const url = new URL(key, base);
      if (url.hostname !== apiHostname && url.hostname !== (typeof window === 'undefined' ? '' : window.location.hostname)) {
        hostname = url.hostname.toLowerCase();
      }
      key = url.pathname;
    } catch { /* Use the original value when it is not a valid URL. */ }
  }

  try {
    key = decodeURIComponent(key);
  } catch { /* Keep the original path when its encoding is malformed. */ }
  key = key.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  key = key.replace(/^\/?(?:public\/|storage\/app\/public\/|app\/public\/)/i, '');
  key = key.replace(/^\/?api\/(?:proxy\/|v\d+\/)?storage\//i, '');
  key = key.replace(/^\/?storage\//i, '');
  key = key.split(/[?#]/, 1)[0].toLowerCase();
  return hostname ? `${hostname}:${key}` : key;
}

function asRecord(value: unknown): PhotoRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as PhotoRecord
    : null;
}

export function collectReportPhotoPaths(value: unknown): string[] {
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
  const record = asRecord(value);
  if (!record) return [];
  const mime = String(record.mime_type ?? record.mime ?? record.type ?? "").toLowerCase();
  if (mime.includes("pdf") || mime.startsWith("application/")) return [];

  for (const key of PHOTO_PATH_KEYS) {
    const path = record[key];
    if (typeof path === "string" && path.trim()) return [path.trim()];
  }
  return PHOTO_LIST_KEYS.flatMap((key) => collectReportPhotoPaths(record[key]));
}

export function collectReportPhotos(value: unknown): string[] {
  const report = asRecord(value);
  if (!report) return [];
  const paths = [
    report?.fotos,
    report?.photos,
    report?.foto,
    report?.["foto[]"],
    report?.foto_url,
    report?.url_foto,
    report?.foto_laporan,
    report?.foto_scan,
    report?.foto_scan_geolistrik,
    report?.foto_survei,
    report?.foto_survei_url,
    report?.foto_hasil_survei,
    report?.foto_hasil_survei_url,
    report?.foto_dokumentasi_url,
    report?.dokumentasi,
    report?.dokumentasi_url,
    report?.url_dokumentasi,
    report?.dokumentasi_survei,
    report?.dokumentasi_survei_url,
    report?.url_dokumentasi_survei,
    report?.foto_dokumentasi,
    report?.foto_dokumentasi_survei,
    report?.foto_hasil,
    report?.file_dokumentasi,
    report?.gambar,
    report?.images,
    report?.lampiran,
    report?.lampiran_foto,
    report?.attachments,
    report?.file_path,
    report?.url,
  ].flatMap(collectReportPhotoPaths);

  // Backend kadang mengirim foto yang sama lewat beberapa properti sekaligus
  // (mis. `foto` dan `foto_url`) dengan bentuk path yang berbeda.
  return deduplicateReportPhotoUrls(paths, 'https://api.sijangkar.com/api/v1');
}

export function deduplicateReportPhotoUrls(
  urls: string[],
  configuredApiUrl = 'https://api.sijangkar.com/api/v1',
): string[] {
  const seen = new Set<string>();
  return urls.filter((url) => {
    const key = getPhotoDeduplicationKey(url, configuredApiUrl);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function deduplicateReportPhotoUrlsByContent(urls: string[]): Promise<string[]> {
  if (urls.length < 2 || !globalThis.crypto?.subtle) return urls;

  const hashes = await Promise.all(urls.map(async (url): Promise<string | null> => {
    try {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) return null;
      const contents = await response.arrayBuffer();
      const digest = await globalThis.crypto.subtle.digest('SHA-256', contents);
      return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    } catch {
      return null;
    }
  }));

  const seen = new Set<string>();
  return urls.filter((url, index) => {
    const hash = hashes[index];
    if (!hash) return true;
    if (seen.has(hash)) return false;
    seen.add(hash);
    return true;
  });
}

export function resolveReportPhotoUrl(value: unknown, configuredApiUrl = "https://api.sijangkar.com/api/v1"): string {
  const record = asRecord(value);
  if (record) {
    return resolveReportPhotoUrl(record.url_file ?? record.url_foto ?? record.url ?? record.file_url ?? record.path ?? record.file_path ?? record.nama_file ?? record.foto ?? record.dokumentasi, configuredApiUrl);
  }
  if (typeof value !== "string" || !value.trim()) return "";

  const path = value.trim();
  if (/^(data:|blob:)/i.test(path)) return path;
  if (/^(https?:)?\/\//i.test(path)) {
    try {
      const absolute = new URL(path, typeof window === 'undefined' ? undefined : window.location.origin);
      const configuredHost = new URL(configuredApiUrl).hostname;
      if (absolute.hostname === configuredHost) {
        return `/api/proxy/${absolute.pathname.replace(/^\/(?:api\/v\d+\/)?/, '')}${absolute.search}`;
      }
    } catch { /* Return unrelated or invalid remote URLs unchanged. */ }
    return path;
  }

  const apiOrigin = configuredApiUrl.replace(/\/api(?:\/v\d+)?\/?$/i, "").replace(/\/$/, "");
  let normalizedPath = path.replace(/^\/+/, "").replace(/^public\//i, "");
  normalizedPath = normalizedPath.replace(/^storage\/app\/public\//i, "storage/").replace(/^app\/public\//i, "storage/");
  normalizedPath = normalizedPath.replace(/^api(?:\/v\d+)?\/storage\//i, "storage/");
  // Backend feedback documents live under the public dashboard path, outside Laravel's storage symlink.
  if (!normalizedPath.startsWith("storage/") && !normalizedPath.startsWith("dashboard/peta/feedback/")) normalizedPath = `storage/${normalizedPath}`;

  if (/^https?:\/\//i.test(apiOrigin)) return `/api/proxy/${normalizedPath}`;
  return `/${normalizedPath}`;
}

export function collectSurveyDocumentationUrls(value: unknown): string[] {
  const survey = asRecord(value);
  if (!survey) return [];
  const values = [
    ...collectReportPhotos(survey),
    survey?.foto_scan_geolistrik,
    survey?.foto_dokumentasi_url,
    survey?.foto_survei,
    survey?.foto_survei_url,
    survey?.foto_hasil_survei,
    survey?.foto_hasil_survei_url,
    survey?.url_dokumentasi,
    survey?.foto_scan,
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

  return deduplicateReportPhotoUrls(values.flatMap(collectReportPhotoPaths).map((value) => resolveReportPhotoUrl(value)).filter(Boolean));
}
