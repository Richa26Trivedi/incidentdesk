import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };

  // Restore the session after a page refresh.
  useEffect(() => {
    window.addEventListener('session-expired', logout);
    if (tokenStore.get()) {
      api('/auth/me')
        .then((data) => setUser(data.user))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  /** mode is "login" or "register". */
  const authenticate = async (mode, form) => {
    const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
    tokenStore.set(data.token);
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, loading, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
