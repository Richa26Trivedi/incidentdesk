export const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

/** Short SLA label for one target, e.g. resolve or acknowledge. */
export function slaState({ completedAt, breached, dueAt }) {
  if (completedAt) return breached ? { text: 'Missed', tone: 'bad' } : { text: 'Met', tone: 'good' };
  if (breached) return { text: 'Breached', tone: 'bad' };
  const left = Math.max(0, Math.round((new Date(dueAt) - Date.now()) / 60000));
  return { text: `${formatDuration(left)} left`, tone: 'neutral' };
}
