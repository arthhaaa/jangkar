const ASSIGNMENT_KEYS = [
  'petugas_ids',
  'tim_petugas',
  'assigned_petugas_ids',
  'petugas_ditugaskan_ids',
  'id_petugas',
  'petugas_id',
  'id_petugas_ditugaskan',
  'id_user_petugas',
  'user_id_petugas',
  'assigned_user_ids',
  'petugas_terpilih_ids',
  'staff_ids',
  'assignee_ids',
  'petugas',
  'assigned_petugas',
  'petugas_ditugaskan',
  'petugas_bertugas',
  'petugas_terpilih',
  'assigned_to',
  'assignees',
  'users',
] as const;

type AssignmentRecord = Record<string, unknown>;

function isRecord(value: unknown): value is AssignmentRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeIds(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap(normalizeIds);
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return [];
    if (text.startsWith('[') || text.startsWith('{')) {
      try { return normalizeIds(JSON.parse(text)); } catch { /* Support comma-separated IDs below. */ }
    }
    return text.split(',').map((id) => id.trim()).filter(Boolean);
  }
  if (typeof value === 'number') return [String(value)];
  if (!isRecord(value)) return [];
  const pivot = isRecord(value.pivot) ? value.pivot : undefined;

  const userId = value.id_user
    ?? value.user_id
    ?? value.id_petugas
    ?? value.petugas_id
    ?? pivot?.id_user
    ?? pivot?.user_id;
  if (userId != null) return [String(userId)];

  const nestedIds = [
    ...ASSIGNMENT_KEYS.map((key) => value[key]),
    value.data,
    value.items,
    value.pivot,
  ].flatMap(normalizeIds);
  if (nestedIds.length) return nestedIds;
  return value.id == null ? [] : [String(value.id)];
}

export function getAssignedPetugasIds(input: unknown): string[] {
  if (!isRecord(input)) return [];
  const report = input;
  const latestFeedback = report.latest_feedback
    ?? report.latestFeedback
    ?? report.feedback_terakhir
    ?? report.feedback
    ?? (Array.isArray(report.feedbacks) ? report.feedbacks[0] : null);
  const feedbackRoots: AssignmentRecord[] = [
    latestFeedback,
    report.validasi,
    report.status_terakhir,
    report.penugasan,
    report.assignment,
  ].flatMap((value): AssignmentRecord[] => Array.isArray(value)
    ? value.filter(isRecord)
    : isRecord(value) ? [value] : []);
  const roots = [report, ...feedbackRoots];
  return Array.from(new Set(roots.flatMap((root) => ASSIGNMENT_KEYS.map((key) => root?.[key]).flatMap(normalizeIds))));
}
