import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  login as apiLogin,
  register as apiRegister,
  getMe,
  setUnauthorizedHandler,
} from '../services/api';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../config/constants';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearStoredAuth() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

function persistAuth(token, user) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  if (user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [isInitializing, setIsInitializing] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const establishSession = useCallback(async (jwt, sessionUser) => {
    persistAuth(jwt, sessionUser);
    setToken(jwt);

    if (sessionUser) {
      setUser(sessionUser);
      return;
    }

    const meResp = await getMe();
    setUser(meResp.data);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(meResp.data));
  }, []);

  const login = useCallback(
    async (username, password) => {
      setIsSubmitting(true);
      setAuthError(null);
      try {
        const resp = await apiLogin(username, password);
        const { token: jwt, user: sessionUser } = resp.data || {};
        if (!jwt) throw new Error('No token returned');
        await establishSession(jwt, sessionUser);
        return true;
      } catch (e) {
        console.error('Login error', e);
        setAuthError('Login failed. Check username/password and backend logs.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [establishSession]
  );

  const register = useCallback(
    async (username, password) => {
      setIsSubmitting(true);
      setAuthError(null);
      try {
        const resp = await apiRegister(username, password);
        const { token: jwt, user: sessionUser } = resp.data || {};
        if (!jwt) throw new Error('No token returned');
        await establishSession(jwt, sessionUser);
        return true;
      } catch (e) {
        console.error('Register error', e);
        setAuthError('Registration failed. Username may already exist.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [establishSession]
  );

  useEffect(() => {
    let cancelled = false;

    async function validateSession() {
      const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!storedToken) {
        setIsInitializing(false);
        return;
      }

      try {
        const meResp = await getMe();
        if (!cancelled) {
          setToken(storedToken);
          setUser(meResp.data);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(meResp.data));
        }
      } catch {
        if (!cancelled) {
          logout();
        }
      } finally {
        if (!cancelled) {
          setIsInitializing(false);
        }
      }
    }

    validateSession();
    return () => {
      cancelled = true;
    };
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = {
    user,
    isAuthenticated: !!token,
    isInitializing,
    isSubmitting,
    authError,
    clearAuthError: () => setAuthError(null),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
