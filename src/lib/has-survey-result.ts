type SurveyRecord = Record<string, unknown>;

function isRecord(value: unknown): value is SurveyRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasValue(value: unknown): boolean {
  if (typeof value === 'string') return Boolean(value.trim()) && !['false', 'null', 'undefined'].includes(value.trim().toLowerCase());
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.some(hasValue);
  if (isRecord(value)) return Object.values(value).some(hasValue);
  return false;
}

function isEnabled(value: unknown): boolean {
  return value === true || value === 1 || (typeof value === 'string' && ['true', '1', 'yes', 'ya'].includes(value.trim().toLowerCase()));
}

export function hasSurveyResult(value: unknown): boolean {
  if (!isRecord(value)) return false;

  const flags = [value.is_hasil_survei_geolistrik, value.is_sudah_disurvei, value.survei_terisi];
  if (flags.some(isEnabled)) return true;

  const surveyRecords = [
    value.latest_survei,
    value.latestSurvei,
    value.survei_terpilih,
    value.surveis,
    value.survei_lapangan,
  ];
  if (surveyRecords.some(hasValue)) return true;

  const resultFields = [
    value.hasil_survei,
    value.hasil_geolistrik,
    value.catatan_hasil,
    value.catatan_hasil_survei,
    value.dokumentasi_survei,
    value.dokumentasi_survei_url,
    value.dokumentasi_url,
    value.foto_scan,
    value.foto_scan_geolistrik,
  ];
  return resultFields.some(hasValue);
}
