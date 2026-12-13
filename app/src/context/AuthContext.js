import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setAuthToken, setUnauthorizedHandler } from '../api';

const AuthContext = createContext(null);
const KEY = 'cms_auth_v1';

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setAdmin(null);
    await AsyncStorage.removeItem(KEY);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    (async () => {
      try {
        const saved = JSON.parse((await AsyncStorage.getItem(KEY)) || 'null');
        if (saved?.token) {
          setAuthToken(saved.token);
          setToken(saved.token);
          setAdmin(saved.admin);
          api.get('/auth/me').then((r) => setAdmin(r.admin)).catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [logout]);

  const saveSession = async ({ token: t, admin: a }) => {
    setAuthToken(t);
    setToken(t);
    setAdmin(a);
    await AsyncStorage.setItem(KEY, JSON.stringify({ token: t, admin: a }));
  };

  const login = async (identifier, password) => saveSession(await api.post('/auth/login', { identifier, password }));
  const register = async (data) => saveSession(await api.post('/auth/register', data));

  return (
    <AuthContext.Provider value={{ admin, token, loading, login, register, logout, saveSession, setAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
