const COMPLETED_TICKETS_KEY = 'jangkar:petugas-survei-selesai';

export function getCompletedSurveyTickets(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(window.sessionStorage.getItem(COMPLETED_TICKETS_KEY) || '[]');
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function markSurveyTicketCompleted(ticket: string) {
  if (typeof window === 'undefined' || !ticket.trim()) return;
  const tickets = new Set(getCompletedSurveyTickets());
  tickets.add(ticket.trim().toLowerCase());
  window.sessionStorage.setItem(COMPLETED_TICKETS_KEY, JSON.stringify([...tickets]));
}
