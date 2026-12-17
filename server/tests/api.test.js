// Integration tests against a real MongoDB.
// By default a temporary one is downloaded on first run; or set TEST_MONGO_URI
// to an EMPTY throwaway database (it is dropped afterwards).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');

let memoryServer;
let api;
let token;
let otherToken;
let id;

const as = (req, value = token) => req.set('Authorization', `Bearer ${value}`);
const register = (email) =>
  api.post('/api/auth/register').send({ name: 'Tester', email, password: 'secret-pass-1' });

before(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: 'incidentdesk_test' });
  await mongoose.connection.db.dropDatabase();
  await mongoose.syncIndexes();
  api = request(createApp({ jwtSecret: 'test-secret', clientOrigin: '*' }));
}, { timeout: 300000 });

after(async () => {
  await mongoose.connection.db?.dropDatabase();
  await mongoose.disconnect();
  await memoryServer?.stop();
});

test('registers users and rejects a duplicate email', async () => {
  const first = await register('a@example.com').expect(201);
  token = first.body.token;
  assert.equal(first.body.user.passwordHash, undefined);
  otherToken = (await register('b@example.com').expect(201)).body.token;
  await register('A@example.com').expect(409);
});

test('login rejects a wrong password', async () => {
  await api.post('/api/auth/login').send({ email: 'a@example.com', password: 'nope-nope' }).expect(401);
  await api.post('/api/auth/login').send({ email: 'a@example.com', password: 'secret-pass-1' }).expect(200);
});

test('protected routes need a token', async () => {
  await api.get('/api/incidents').expect(401);
});

test('creating an incident validates input', async () => {
  const res = await as(api.post('/api/incidents')).send({ title: 'x' }).expect(400);
  assert.ok(res.body.error.details.severity);
});

test('creates, lists and searches incidents', async () => {
  const res = await as(api.post('/api/incidents'))
    .send({ title: 'API is down', description: 'All requests time out', service: 'gateway', severity: 'critical' })
    .expect(201);
  id = res.body.incident._id;
  assert.equal(res.body.incident.status, 'open');

  const found = await as(api.get('/api/incidents?q=gate&severity=critical')).expect(200);
  assert.equal(found.body.total, 1);
  const none = await as(api.get('/api/incidents?status=resolved')).expect(200);
  assert.equal(none.body.total, 0);
});

test('assigns a user and adds a note', async () => {
  const { body } = await as(api.get('/api/users')).expect(200);
  await as(api.patch(`/api/incidents/${id}/assignee`)).send({ assignee: body.users[0].id }).expect(200);
  const res = await as(api.post(`/api/incidents/${id}/notes`)).send({ message: 'Looking now' }).expect(201);
  assert.equal(res.body.incident.timeline.length, 3);
  assert.ok(res.body.incident.timeline.every((event) => event.createdAt));
});

test('follows the status workflow', async () => {
  const url = `/api/incidents/${id}/status`;
  await as(api.patch(url)).send({ status: 'acknowledged' }).expect(200);
  await as(api.patch(url)).send({ status: 'resolved' }).expect(400); // note required
  await as(api.patch(url)).send({ status: 'resolved', note: 'Restarted gateway' }).expect(200);
  await as(api.patch(url)).send({ status: 'open' }).expect(409);

  const stats = await as(api.get('/api/incidents/stats')).expect(200);
  assert.equal(stats.body.byStatus.resolved, 1);
});

test('reopens a resolved incident', async () => {
  const res = await as(api.patch(`/api/incidents/${id}/status`)).send({ status: 'acknowledged' }).expect(200);
  assert.equal(res.body.incident.resolvedAt, null);
});

test('"mine" returns only incidents assigned to the caller', async () => {
  const { body } = await as(api.get('/api/auth/me')).expect(200);
  await as(api.patch(`/api/incidents/${id}/assignee`)).send({ assignee: body.user.id }).expect(200);
  assert.equal((await as(api.get('/api/incidents?mine=true')).expect(200)).body.total, 1);
  assert.equal((await as(api.get('/api/incidents?mine=true'), otherToken).expect(200)).body.total, 0);
});

test('paginates the list', async () => {
  for (let n = 1; n <= 10; n += 1) {
    await as(api.post('/api/incidents'))
      .send({ title: `Paging case ${n}`, description: 'Created for pagination', service: 'worker', severity: 'low' })
      .expect(201);
  }
  const second = await as(api.get('/api/incidents?page=2')).expect(200);
  assert.equal(second.body.pages, 2);
  assert.equal(second.body.incidents.length, 1);
});

test('handles bad and unknown ids', async () => {
  await as(api.get('/api/incidents/abc')).expect(400);
  await as(api.get(`/api/incidents/${new mongoose.Types.ObjectId()}`)).expect(404);
});

test('only the reporter can delete', async () => {
  await as(api.delete(`/api/incidents/${id}`), otherToken).expect(403);
  await as(api.delete(`/api/incidents/${id}`)).expect(204);
  await as(api.get(`/api/incidents/${id}`)).expect(404);
});
