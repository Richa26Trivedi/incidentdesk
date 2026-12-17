import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewIncident from './pages/NewIncident.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Login />;

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">IncidentDesk</Link>
        <div className="row">
          <span className="muted">{user.name}</span>
          <button className="ghost" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/incidents/new" element={<NewIncident />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
