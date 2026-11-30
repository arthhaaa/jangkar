/** Normalize common API and PostGIS Point formats to [longitude, latitude]. */
export function parsePointCoordinates(input: any): [number, number] | null {
  let value = input;

  if (typeof value === 'string') {
    const text = value.trim();
    try {
      value = JSON.parse(text);
    } catch {
      const wkbHex = text.replace(/^\\x/i, '').replace(/\s/g, '');
      if (/^[0-9a-f]+$/i.test(wkbHex) && wkbHex.length >= 42 && wkbHex.length % 2 === 0) {
        const bytes = Uint8Array.from(wkbHex.match(/.{2}/g) || [], (byte) => Number.parseInt(byte, 16));
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const littleEndian = bytes[0] === 1;
        const geometryType = view.getUint32(1, littleEndian);
        const hasSrid = (geometryType & 0x20000000) !== 0;
        const coordinateOffset = 5 + (hasSrid ? 4 : 0);
        if (bytes.length < coordinateOffset + 16) return null;
        const longitude = view.getFloat64(coordinateOffset, littleEndian);
        const latitude = view.getFloat64(coordinateOffset + 8, littleEndian);
        return Number.isFinite(longitude) && Number.isFinite(latitude) ? [longitude, latitude] : null;
      }

      const pointMatch = text.match(/^\s*POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)\s*$/i);
      if (!pointMatch) return null;
      const longitude = Number(pointMatch[1]);
      const latitude = Number(pointMatch[2]);
      return Number.isFinite(longitude) && Number.isFinite(latitude) ? [longitude, latitude] : null;
    }
  }

  if (value?.type === 'Feature') value = value.geometry;
  if (value?.type === 'Point' && Array.isArray(value.coordinates)) value = value.coordinates;
  else if (value && !Array.isArray(value) && Array.isArray(value.coordinates)) value = value.coordinates;

  // Some API responses expose a point as named fields rather than GeoJSON.
  if (value && !Array.isArray(value)) {
    const longitude = value.longitude ?? value.lng ?? value.lon;
    const latitude = value.latitude ?? value.lat;
    if (longitude != null && latitude != null) {
      const coordinates: [number, number] = [Number(longitude), Number(latitude)];
      return coordinates.every(Number.isFinite) ? coordinates : null;
    }
  }

  if (!Array.isArray(value) || value.length < 2) return null;
  const longitude = Number(value[0]);
  const latitude = Number(value[1]);
  return Number.isFinite(longitude) && Number.isFinite(latitude) ? [longitude, latitude] : null;
}

/** Try each known report location field; a present but empty field must not hide a valid fallback. */
export function parseReportCoordinates(report: any): [number, number] | null {
  const candidates = [
    report?.lokasi_parsed,
    report?.koordinat,
    report?.lokasi,
    report?.geometry,
    report?.coordinates,
  ];

  for (const candidate of candidates) {
    const coordinates = parsePointCoordinates(candidate);
    if (coordinates) return coordinates;
  }

  return parsePointCoordinates(report);
}
