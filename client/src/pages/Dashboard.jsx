import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Badge from '../components/Badge.jsx';
import { formatDate, formatDuration, slaState } from '../format.js';

export default function Dashboard() {
  // Filters live in the URL, so they survive refresh and can be shared.
  const [params, setParams] = useSearchParams();
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const query = params.toString();

  useEffect(() => {
    // Cancel the older request so a slow response cannot overwrite a newer one.
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    Promise.all([api(`/incidents?${query}`, { signal }), api('/incidents/stats', { signal })])
      .then(([list, summary]) => {
        setResult(list);
        setStats(summary);
      })
      .catch((err) => err.name !== 'AbortError' && setError(err.message));
    return () => controller.abort();
  }, [query]);

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  const cards = stats && [
    ['Open', stats.byStatus.open],
    ['Acknowledged', stats.byStatus.acknowledged],
    ['SLA breaches', stats.activeBreaches, stats.activeBreaches > 0 && 'bad'],
    ['Avg. time to acknowledge', formatDuration(stats.meanMinutesToAcknowledge)],
    ['Avg. time to resolve', formatDuration(stats.meanMinutesToResolve)],
  ];

  return (
    <>
      <div className="row between">
        <h1>Incidents</h1>
        <Link className="button" to="/incidents/new">Report incident</Link>
      </div>

      {cards && (
        <section className="stats">
          {cards.map(([label, value, tone]) => (
            <div className="card stat" key={label}>
              <span className="muted">{label}</span>
              <strong className={tone || ''}>{value}</strong>
            </div>
          ))}
        </section>
      )}

      <div className="filters">
        <input
          type="search"
          aria-label="Search by title or service"
          placeholder="Search title or service"
          maxLength={60}
          value={params.get('q') || ''}
          onChange={(event) => setFilter('q', event.target.value)}
        />
        <select aria-label="Status" value={params.get('status') || ''} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </select>
        <select aria-label="Severity" value={params.get('severity') || ''} onChange={(e) => setFilter('severity', e.target.value)}>
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <label className="row check">
          <input
            type="checkbox"
            checked={params.get('mine') === 'true'}
            onChange={(e) => setFilter('mine', e.target.checked ? 'true' : '')}
          />
          Assigned to me
        </label>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      {!result && !error && <p className="muted">Loading incidents…</p>}
      {result?.incidents.length === 0 && <p className="card muted">No incidents match.</p>}

      {result?.incidents.length > 0 && (
        <ul className="list">
          {result.incidents.map((incident) => {
            // Show the timer that matters now: acknowledge first, then resolve.
            const target = incident.acknowledgedAt ? 'resolve' : 'acknowledge';
            const sla = slaState(incident.sla[target]);
            return (
              <li key={incident._id}>
                <Link to={`/incidents/${incident._id}`} className="card item">
                  <div>
                    <strong>{incident.title}</strong>
                    <span className="muted">
                      {incident.service} · {formatDate(incident.createdAt)} · {incident.assignee?.name || 'Unassigned'}
                    </span>
                  </div>
                  <div className="row">
                    <Badge tone={incident.severity}>{incident.severity}</Badge>
                    <Badge tone="neutral">{incident.status}</Badge>
                    <Badge tone={sla.tone}>{target === 'resolve' ? 'Resolve' : 'Ack'}: {sla.text}</Badge>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {result && result.pages > 1 && (
        <div className="row pager">
          <button className="ghost" disabled={result.page <= 1} onClick={() => setFilter('page', String(result.page - 1))}>
            Previous
          </button>
          <span className="muted">Page {result.page} of {result.pages}</span>
          <button className="ghost" disabled={result.page >= result.pages} onClick={() => setFilter('page', String(result.page + 1))}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
