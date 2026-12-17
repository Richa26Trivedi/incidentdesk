// Adds demo users and incidents. Safe to re-run: it only replaces its own demo data.
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { loadConfig } = require('../src/config/env');
const { connectDb } = require('../src/config/db');
const User = require('../src/models/User');
const Incident = require('../src/models/Incident');

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000);

async function seed() {
  await connectDb(loadConfig().mongoUri);
  const emails = ['asha@example.com', 'ravi@example.com'];
  const old = await User.find({ email: { $in: emails } });
  await Incident.deleteMany({ reporter: { $in: old.map((user) => user._id) } });
  await User.deleteMany({ email: { $in: emails } });

  const passwordHash = await bcrypt.hash('demo-password', 10);
  const [asha, ravi] = await User.create([
    { name: 'Asha (demo)', email: emails[0], passwordHash },
    { name: 'Ravi (demo)', email: emails[1], passwordHash },
  ]);

  const rows = [
    ['Checkout API returning 502 errors', 'payments-api', 'critical', 'open', 40],
    ['Build pipeline stuck in queue', 'ci-runner', 'medium', 'acknowledged', 95],
    ['Login latency above 3 seconds', 'auth-service', 'high', 'acknowledged', 20],
    ['Disk usage at 91% on log node', 'logging', 'low', 'open', 200],
    ['TLS certificate expired on staging', 'gateway', 'high', 'resolved', 600],
  ];

  for (const [title, service, severity, status, age] of rows) {
    const createdAt = minutesAgo(age);
    await Incident.create({
      title,
      service,
      severity,
      status,
      description: `Demo incident: ${title.toLowerCase()}.`,
      reporter: asha._id,
      assignee: status === 'open' ? null : ravi._id,
      createdAt,
      acknowledgedAt: status === 'open' ? null : minutesAgo(age - 12),
      resolvedAt: status === 'resolved' ? minutesAgo(age - 90) : null,
      timeline: [{ type: 'created', message: 'Incident reported', author: asha._id, createdAt }],
    });
  }
  console.log('Seeded. Sign in with asha@example.com / demo-password');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
