import { formatDate } from '../format.js';

export default function Timeline({ events, note, onNoteChange, onSubmit, busy }) {
  return (
    <div className="card">
      <h2>Timeline</h2>
      <ol className="timeline">
        {events.map((event) => (
          <li key={event._id}>
            <span className="pre">{event.message}</span>
            <small className="muted">{event.author?.name} · {formatDate(event.createdAt)}</small>
          </li>
        ))}
      </ol>
      <form onSubmit={onSubmit}>
        <textarea
          aria-label="Note"
          placeholder="Add an update. A note is required to resolve."
          value={note}
          maxLength={1000}
          rows={3}
          onChange={(event) => onNoteChange(event.target.value)}
        />
        <button className="ghost" disabled={busy || !note.trim()}>Add note</button>
      </form>
    </div>
  );
}
