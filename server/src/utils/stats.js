const { SEVERITIES, STATUSES } = require('./constants');
const { computeSla } = require('./sla');

function averageMinutes(incidents, field) {
  const durations = incidents
    .filter((incident) => incident[field])
    .map((incident) => (incident[field] - incident.createdAt) / 60000);
  if (!durations.length) return null;
  return Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length);
}

function buildStats(incidents, now = new Date()) {
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  const activeBySeverity = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  let activeBreaches = 0;

  for (const incident of incidents) {
    byStatus[incident.status] += 1;
    if (incident.status === 'resolved') continue;

    activeBySeverity[incident.severity] += 1;
    const sla = computeSla(incident, now);
    const lateToAcknowledge = !incident.acknowledgedAt && sla.acknowledge.breached;
    if (lateToAcknowledge || sla.resolve.breached) activeBreaches += 1;
  }

  return {
    total: incidents.length,
    byStatus,
    activeBySeverity,
    activeBreaches,
    meanMinutesToAcknowledge: averageMinutes(incidents, 'acknowledgedAt'),
    meanMinutesToResolve: averageMinutes(incidents, 'resolvedAt'),
  };
}

module.exports = { buildStats };
