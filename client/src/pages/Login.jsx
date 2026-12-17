import { useState } from 'react';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { authenticate } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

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
      await authenticate(mode, form);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <main className="narrow">
      <h1>IncidentDesk</h1>
      <p className="muted">Report, track and resolve service incidents before the SLA runs out.</p>
      <form className="card" onSubmit={submit}>
        <h2>{isRegister ? 'Create account' : 'Sign in'}</h2>
        {error && <p className="alert" role="alert">{error.message}</p>}
        {isRegister && (
          <Field label="Name" error={error?.details?.name}>
            <input {...bind('name')} maxLength={60} autoComplete="name" />
          </Field>
        )}
        <Field label="Email" error={error?.details?.email}>
          <input type="email" {...bind('email')} autoComplete="email" />
        </Field>
        <Field label="Password" error={error?.details?.password}>
          <input
            type="password"
            {...bind('password')}
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </Field>
        <button disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(isRegister ? 'login' : 'register');
            setError(null);
          }}
        >
          {isRegister ? 'I already have an account' : 'Create a new account'}
        </button>
      </form>
    </main>
  );
}
