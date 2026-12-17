const HttpError = require('./HttpError');

// Allowed status changes. Anything not listed here is rejected.
const TRANSITIONS = {
  open: ['acknowledged', 'resolved'],
  acknowledged: ['resolved'],
  resolved: ['acknowledged'], // reopen
};

/** Mutates the incident to its new status and keeps the timestamps consistent. */
function applyTransition(incident, nextStatus, now = new Date()) {
  if (!TRANSITIONS[incident.status].includes(nextStatus)) {
    throw new HttpError(409, `Cannot move an incident from "${incident.status}" to "${nextStatus}"`);
  }
  incident.status = nextStatus;
  // The first acknowledgement is kept, so reopening does not rewrite history.
  if (!incident.acknowledgedAt) incident.acknowledgedAt = now;
  incident.resolvedAt = nextStatus === 'resolved' ? now : null;
}

module.exports = { TRANSITIONS, applyTransition };
