# IncidentDesk

A MERN application for reporting, tracking and resolving service incidents against SLA targets.

**Problem:** small engineering teams often handle outages in chat threads, where it is unclear who owns a problem, whether it is running late, and how it was fixed. IncidentDesk gives each incident an owner, a status, a timer and a history.

## Features
- Register and sign in (JWT, bcrypt password hashing)
- Report incidents with severity and affected service
- Status workflow: `open → acknowledged → resolved`, with reopen; invalid moves are rejected
- A resolution note is required to resolve
- Assign owners and keep a timeline of every change and note
- Acknowledge and resolve SLA timers per severity
- Dashboard: open counts, active breaches, mean time to acknowledge and resolve
- Search, filters (including "Assigned to me") and pagination

| Severity | Acknowledge | Resolve |
|---|---|---|
| Critical | 15 min | 4 h |
| High | 30 min | 8 h |
| Medium | 2 h | 24 h |
| Low | 8 h | 3 days |

## Screenshots
![Dashboard](docs/screenshots/dashboard.png)
![Incident detail](docs/screenshots/detail.png)

## Technologies
React, React Router, Vite · Node.js, Express · MongoDB, Mongoose · JWT, bcrypt, Helmet, rate limiting · node:test, Supertest · GitHub Actions

## Architecture
```
React (client) ──HTTP/JSON──▶ Express routes ▶ auth middleware ▶ controllers ▶ Mongoose ▶ MongoDB
                                                                     │
                                                   utils: validation, workflow, SLA, stats
```
```
server/src  config/ models/ routes/ controllers/ middleware/ utils/
client/src  pages/ components/ context/ api.js format.js
```

Design decisions:
- Business rules (workflow, SLA, stats) are plain functions, so they are tested without a database.
- SLA state is calculated when data is read, so no background job is needed and it cannot go stale.
- Timeline entries are embedded in the incident because they are always read with it.
- Optimistic concurrency stops two users silently overwriting each other.

## Setup
Requires Node.js 22+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all
cp server/.env.example server/.env   # Windows cmd: copy server\.env.example server\.env
                                     # set MONGO_URI and JWT_SECRET
npm run seed                         # optional demo data
npm run dev
```
Open http://localhost:5173. Demo login after seeding: `asha@example.com` / `demo-password`.

## Testing
```bash
npm test
```
- Unit tests cover workflow rules, SLA timing, statistics and validation.
- Integration tests cover authentication, validation, CRUD, workflow and permissions against a real MongoDB. A temporary one is downloaded on the first run.

## Deployment
One Node service can serve both parts. On a host such as Render:
- Build command: `npm ci --prefix server && npm ci --prefix client && npm run build`
- Start command: `npm start`
- Environment: `MONGO_URI`, `JWT_SECRET`, `TRUST_PROXY=1`

## API
All routes are under `/api`. Everything except health, register and login needs `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | /health | Health check |
| POST | /auth/register, /auth/login | Get a token |
| GET | /auth/me, /users | Current user, user list |
| GET, POST | /incidents | List (`q`, `status`, `severity`, `mine`, `page`), create |
| GET | /incidents/stats | Dashboard figures |
| GET, DELETE | /incidents/:id | Read; delete (reporter only) |
| PATCH | /incidents/:id/status | Change status |
| PATCH | /incidents/:id/assignee | Assign or unassign |
| POST | /incidents/:id/notes | Add a timeline note |

## Known limitations
- No roles or teams: any registered user can view and update every incident.
- The token is kept in localStorage, which is readable if the site ever has an XSS flaw. An httpOnly cookie would be safer.
- No refresh tokens or password reset; sessions last 8 hours.
- Statistics load all incidents into memory; a MongoDB aggregation would scale better.
- SLA targets are fixed in code and count calendar time, not business hours.
- No live updates; refresh to see other users' changes.
- Frontend tests cover formatting and SLA labels only, not components.

## AI development experience

| # | Activity | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | Traced the incident resolution workflow | Explained how the Resolve button connects the frontend, API, backend controller and database. | Checked the component files, API calls, status validation and MongoDB save operation. | Understood the complete incident resolution workflow. |
| 2 | Reviewed backend security | Identified potential authorization issues and suggested improvements to incident access control. | Reviewed the incident controller and confirmed that role-based and team-based permissions are not implemented. | Identified an authorization gap and documented possible security improvements. |
| 3 | Reviewed SLA monitoring and calculations | Explained how SLA deadlines and breach detection work based on incident severity and creation time. | Checked SLA calculations for Critical, High, Medium and Low severity incidents and reviewed the related test cases. | Improved understanding of SLA monitoring and verified severity-based response and resolution targets. |
