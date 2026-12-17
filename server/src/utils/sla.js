const { SLA_TARGETS } = require('./constants');

const MINUTE = 60 * 1000;

function measure(startedAt, completedAt, targetMinutes, now) {
  const dueAt = new Date(startedAt.getTime() + targetMinutes * MINUTE);
  const breached = (completedAt || now) > dueAt;
  return { dueAt, completedAt: completedAt || null, breached };
}

/** SLA state is calculated on read, so it can never be stale in the database. */
function computeSla(incident, now = new Date()) {
  const target = SLA_TARGETS[incident.severity];
  return {
    acknowledge: measure(incident.createdAt, incident.acknowledgedAt, target.acknowledge, now),
    resolve: measure(incident.createdAt, incident.resolvedAt, target.resolve, now),
  };
}

module.exports = { computeSla };
