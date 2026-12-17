const Incident = require('../models/Incident');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const { validate, escapeRegex } = require('../utils/validate');
const { SEVERITIES, STATUSES } = require('../utils/constants');
const { applyTransition, TRANSITIONS } = require('../utils/workflow');
const { computeSla } = require('../utils/sla');
const { buildStats } = require('../utils/stats');

const PAGE_SIZE = 10;
const PEOPLE = [
  { path: 'reporter', select: 'name' },
  { path: 'assignee', select: 'name' },
];

async function findIncident(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw new HttpError(404, 'Incident not found');
  return incident;
}

/** Full incident as sent to the client, with names, SLA state and allowed actions. */
async function present(incident) {
  await incident.populate([...PEOPLE, { path: 'timeline.author', select: 'name' }]);
  return {
    ...incident.toObject(),
    sla: computeSla(incident),
    allowedStatuses: TRANSITIONS[incident.status],
  };
}

async function list(req, res) {
  const { status, severity, q, mine } = validate(req.query, {
    status: { oneOf: STATUSES },
    severity: { oneOf: SEVERITIES },
    q: { max: 60 },
    mine: { oneOf: ['true'] },
  });
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);

  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (mine) filter.assignee = req.userId; // taken from the token, not the client
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: pattern }, { service: pattern }];
  }

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline -description')
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate(PEOPLE),
    Incident.countDocuments(filter),
  ]);

  res.json({
    incidents: items.map((item) => ({ ...item.toObject(), sla: computeSla(item) })),
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  });
}

async function stats(req, res) {
  const incidents = await Incident.find()
    .select('status severity createdAt acknowledgedAt resolvedAt')
    .lean();
  res.json(buildStats(incidents));
}

async function create(req, res) {
  const data = validate(req.body, {
    title: { required: true, min: 5, max: 120 },
    description: { required: true, min: 10, max: 2000 },
    service: { required: true, max: 60 },
    severity: { required: true, oneOf: SEVERITIES },
  });
  const incident = await Incident.create({
    ...data,
    reporter: req.userId,
    timeline: [{ type: 'created', message: 'Incident reported', author: req.userId }],
  });
  res.status(201).json({ incident: await present(incident) });
}

async function getOne(req, res) {
  const incident = await findIncident(req.params.id);
  res.json({ incident: await present(incident) });
}

async function changeStatus(req, res) {
  const { status, note } = validate(req.body, {
    status: { required: true, oneOf: STATUSES },
    note: { max: 1000 },
  });
  if (status === 'resolved' && !note) {
    throw new HttpError(400, 'Validation failed', { note: 'Describe how it was resolved' });
  }

  const incident = await findIncident(req.params.id);
  const previous = incident.status;
  applyTransition(incident, status);
  incident.timeline.push({
    type: 'status',
    message: `Status changed from ${previous} to ${status}${note ? `: ${note}` : ''}`,
    author: req.userId,
  });
  await incident.save();
  res.json({ incident: await present(incident) });
}

async function assign(req, res) {
  const { assignee } = validate(req.body, { assignee: { max: 24 } });
  const incident = await findIncident(req.params.id);

  let user = null;
  if (assignee) {
    user = await User.findById(assignee);
    if (!user) throw new HttpError(400, 'Validation failed', { assignee: 'User not found' });
  }

  incident.assignee = user ? user._id : null;
  incident.timeline.push({
    type: 'assignment',
    message: user ? `Assigned to ${user.name}` : 'Assignee removed',
    author: req.userId,
  });
  await incident.save();
  res.json({ incident: await present(incident) });
}

async function addNote(req, res) {
  const { message } = validate(req.body, { message: { required: true, max: 1000 } });
  const incident = await findIncident(req.params.id);
  incident.timeline.push({ type: 'note', message, author: req.userId });
  await incident.save();
  res.status(201).json({ incident: await present(incident) });
}

async function remove(req, res) {
  const incident = await findIncident(req.params.id);
  if (String(incident.reporter) !== req.userId) {
    throw new HttpError(403, 'Only the reporter can delete this incident');
  }
  await incident.deleteOne();
  res.status(204).end();
}

module.exports = { list, stats, create, getOne, changeStatus, assign, addNote, remove };
