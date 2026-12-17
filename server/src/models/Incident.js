const mongoose = require('mongoose');
const { SEVERITIES, STATUSES } = require('../utils/constants');

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

// Timeline entries are embedded: they are always read together with their incident.
const eventSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['created', 'status', 'assignment', 'note'], required: true },
    message: { type: String, required: true, maxlength: 1100 },
    author: { ...userRef, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    service: { type: String, required: true, trim: true, maxlength: 60 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    reporter: { ...userRef, required: true },
    assignee: { ...userRef, default: null },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    timeline: [eventSchema],
  },
  // optimisticConcurrency: if two people save the same version, the second one fails.
  { timestamps: true, optimisticConcurrency: true },
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
