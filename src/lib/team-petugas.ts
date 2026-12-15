type PetugasRecord = {
  [key: string]: unknown;
  nama_panjang?: string;
  nama?: string;
  name?: string;
  user?: unknown;
  petugas?: unknown;
  data?: unknown;
  members?: unknown;
  feedbacks?: unknown;
  latest_feedback?: unknown;
  feedback_terakhir?: unknown;
  feedback?: unknown;
};

function asNames(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap(asNames);
  if (typeof value === 'string' || typeof value === 'number') {
    const name = String(value).trim();
    return name ? [name] : [];
  }
  if (typeof value !== 'object') return [];
  const person = value as PetugasRecord;
  const name = person.nama_panjang ?? person.nama ?? person.name;
  if (typeof name === 'string' && name.trim()) return [name.trim()];
  return [...asNames(person.user), ...asNames(person.petugas), ...asNames(person.data), ...asNames(person.members)];
}

export function getTeamPetugasNames(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const report = value as PetugasRecord;
  const feedbacks = Array.isArray(report.feedbacks) ? report.feedbacks : [];
  const roots = [report, report.latest_feedback, report.feedback_terakhir, report.feedback, ...feedbacks].filter(Boolean);
  for (const root of roots) {
    const names = asNames(root.tim_petugas);
    if (names.length) return [...new Set(names)];
  }
  // Fallback for older API payloads that have not exposed tim_petugas yet.
  for (const root of roots) {
    const names = asNames(root.petugas);
    if (names.length) return [...new Set(names)];
  }
  return [];
}

