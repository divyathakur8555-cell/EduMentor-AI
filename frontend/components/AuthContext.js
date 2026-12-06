import { createContext, useContext, useEffect, useState } from 'react';
import { getStoredToken, getStoredUser, setStoredSession } from '../utils/auth';
import { fetchCurrentUser, logoutUser, updateUserPreferences } from '../services/authService';
import { disconnectSocket } from '../services/socketService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const storedUser = getStoredUser();
    const token = getStoredToken();

    if (storedUser?.preferences?.theme) {
      setTheme(storedUser.preferences.theme);
    }

    if (!token) {
      setLoading(false);
      return;
    }

    fetchCurrentUser()
      .then((freshUser) => {
        setUser(freshUser);
        if (freshUser?.preferences?.theme) {
          setTheme(freshUser.preferences.theme);
        }
      })
      .catch(() => {
        logoutUser();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  }, [theme]);

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (user) {
      try {
        const res = await updateUserPreferences({ theme: nextTheme });
        setUser(res.user);
      } catch {
        // Keep local theme choice even if offline
      }
    }
  };

  const updateSessionUser = (token, nextUser) => {
    setStoredSession(token, nextUser);
    setUser(nextUser);
    if (nextUser?.preferences?.theme) {
      setTheme(nextUser.preferences.theme);
    }
  };

  const logout = () => {
    disconnectSocket();
    logoutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        theme,
        setTheme,
        toggleTheme,
        updateSessionUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
