/** Normalize report-list responses that may be paginated, wrapped, or GeoJSON. */
export function extractReportRows(response: any): any[] {
  const normalizeRows = (rows: any[]) => rows.map((row: any) => row?.type === 'Feature'
    ? { ...(row.properties ?? {}), ...(row.id != null ? { id: row.id } : {}), geometry: row.geometry }
    : row);
  let value = response?.data ?? response;

  for (let depth = 0; depth < 5 && value && !Array.isArray(value); depth += 1) {
    if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
      return normalizeRows(value.features);
    }

    const nested = value.data ?? value.laporan ?? value.reports ?? value.items;
    if (nested == null || nested === value) break;
    value = nested;
  }

  return Array.isArray(value) ? normalizeRows(value) : [];
}
