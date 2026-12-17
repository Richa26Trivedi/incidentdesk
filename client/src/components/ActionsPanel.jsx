import Badge from './Badge.jsx';
import { formatDate, slaState } from '../format.js';

const ACTION_LABELS = { acknowledged: 'Acknowledge', resolved: 'Resolve' };

/** Status buttons, assignee, SLA timers and delete. Holds no state of its own. */
export default function ActionsPanel({ incident, users, busy, canDelete, onStatus, onAssign, onDelete }) {
  const targets = [['Acknowledge', incident.sla.acknowledge], ['Resolve', incident.sla.resolve]];

  return (
    <aside className="card">
      <h2>Actions</h2>
      {incident.allowedStatuses.map((status) => (
        <button key={status} disabled={busy} onClick={() => onStatus(status)}>
          {incident.status === 'resolved' ? 'Reopen' : ACTION_LABELS[status]}
        </button>
      ))}
      <label className="field">
        <span>Assignee</span>
        <select value={incident.assignee?._id || ''} disabled={busy} onChange={(e) => onAssign(e.target.value)}>
          <option value="">Unassigned</option>
          {users.map((person) => (
            <option key={person.id} value={person.id}>{person.name}</option>
          ))}
        </select>
      </label>

      <h2>SLA</h2>
      {targets.map(([label, target]) => {
        const state = slaState(target);
        return (
          <p key={label}>
            {label} <Badge tone={state.tone}>{state.text}</Badge>
            <br />
            <small className="muted">Due {formatDate(target.dueAt)}</small>
          </p>
        );
      })}

      {canDelete && (
        <button className="danger" onClick={onDelete}>Delete incident</button>
      )}
    </aside>
  );
}
