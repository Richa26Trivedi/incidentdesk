const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const STATUSES = ['open', 'acknowledged', 'resolved'];

// Response and resolution targets, in minutes.
const SLA_TARGETS = {
  critical: { acknowledge: 15, resolve: 240 },
  high: { acknowledge: 30, resolve: 480 },
  medium: { acknowledge: 120, resolve: 1440 },
  low: { acknowledge: 480, resolve: 4320 },
};

module.exports = { SEVERITIES, STATUSES, SLA_TARGETS };
