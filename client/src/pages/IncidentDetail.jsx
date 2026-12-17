import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import ActionsPanel from '../components/ActionsPanel.jsx';
import Badge from '../components/Badge.jsx';
import Timeline from '../components/Timeline.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function IncidentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api(`/incidents/${id}`), api('/users')])
      .then(([detail, people]) => {
        setIncident(detail.incident);
        setUsers(people.users);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  /** Every change returns the updated incident, so the screen matches the database. */
  async function update(path, method, body) {
    setBusy(true);
    setError('');
    try {
      const data = await api(`/incidents/${id}${path}`, { method, body });
      setIncident(data.incident);
      return true;
    } catch (err) {
      setError(err.details ? Object.values(err.details).join('. ') : err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status) {
    if (await update('/status', 'PATCH', { status, note })) setNote('');
  }

  async function addNote(event) {
    event.preventDefault();
    if (await update('/notes', 'POST', { message: note })) setNote('');
  }

  async function remove() {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await api(`/incidents/${id}`, { method: 'DELETE' });
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!incident) {
    return error ? (
      <p className="alert">{error} <Link to="/">Back to incidents</Link></p>
    ) : (
      <p className="muted">Loading…</p>
    );
  }

  return (
    <>
      <Link to="/">← All incidents</Link>
      <h1>{incident.title}</h1>
      <div className="row">
        <Badge tone={incident.severity}>{incident.severity}</Badge>
        <Badge tone="neutral">{incident.status}</Badge>
        <span className="muted">{incident.service} · reported by {incident.reporter?.name}</span>
      </div>
      {error && <p className="alert" role="alert">{error}</p>}

      <div className="columns">
        <section>
          <div className="card">
            <p className="pre">{incident.description}</p>
          </div>

          <Timeline events={incident.timeline} note={note} onNoteChange={setNote} onSubmit={addNote} busy={busy} />
        </section>

        <ActionsPanel
          incident={incident}
          users={users}
          busy={busy}
          canDelete={incident.reporter?._id === user.id}
          onStatus={changeStatus}
          onAssign={(assignee) => update('/assignee', 'PATCH', { assignee })}
          onDelete={remove}
        />
      </div>
    </>
  );
}
