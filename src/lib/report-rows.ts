export type ApiRecord = Record<string, unknown>;

export function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Normalize report-list responses that may be paginated, wrapped, or GeoJSON. */
export function extractReportRows(response: unknown): ApiRecord[] {
  const normalizeRows = (rows: unknown[]) => rows.flatMap((row): ApiRecord[] => {
    if (!isApiRecord(row)) return [];
    return [row.type === 'Feature'
      ? { ...(isApiRecord(row.properties) ? row.properties : {}), ...(row.id != null ? { id: row.id } : {}), geometry: row.geometry }
      : row];
  });
  let value: unknown = isApiRecord(response) ? response.data ?? response : response;

  for (let depth = 0; depth < 5 && isApiRecord(value); depth += 1) {
    if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
      return normalizeRows(value.features);
    }

    const nested = value.data ?? value.laporan ?? value.reports ?? value.items;
    if (nested == null || nested === value) break;
    value = nested;
  }

  return Array.isArray(value) ? normalizeRows(value) : [];
}
