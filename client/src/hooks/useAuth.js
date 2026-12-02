import { useCallback, useEffect, useState } from 'react';
import { clearSession, getToken, getUser, subscribeToAuth } from '../auth/session.js';

export function useAuth() {
  const [session, setSession] = useState(() => ({
    token: getToken(),
    user: getUser(),
  }));

  useEffect(() => {
    return subscribeToAuth(() => {
      setSession({ token: getToken(), user: getUser() });
    });
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, []);

  return {
    token: session.token,
    user: session.user,
    isAuthenticated: Boolean(session.token),
    logout,
  };
}
