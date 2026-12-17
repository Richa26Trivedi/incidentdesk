import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Field from '../components/Field.jsx';

const EMPTY = { title: '', service: '', severity: 'medium', description: '' };

export default function NewIncident() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    required: true,
  });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { incident } = await api('/incidents', { method: 'POST', body: form });
      navigate(`/incidents/${incident._id}`);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>Report incident</h1>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <Field label="Title" error={error?.details?.title}>
        <input {...bind('title')} minLength={5} maxLength={120} placeholder="What is broken?" />
      </Field>
      <Field label="Affected service" error={error?.details?.service}>
        <input {...bind('service')} maxLength={60} placeholder="e.g. payments-api" />
      </Field>
      <Field label="Severity" error={error?.details?.severity}>
        <select {...bind('severity')}>
          <option value="critical">Critical: full outage (acknowledge in 15m)</option>
          <option value="high">High: major feature broken (30m)</option>
          <option value="medium">Medium: degraded (2h)</option>
          <option value="low">Low: minor (8h)</option>
        </select>
      </Field>
      <Field label="Description" error={error?.details?.description}>
        <textarea {...bind('description')} rows={5} minLength={10} maxLength={2000} />
      </Field>
      <div className="row">
        <button disabled={busy}>{busy ? 'Saving…' : 'Create incident'}</button>
        <Link to="/">Cancel</Link>
      </div>
    </form>
  );
}
