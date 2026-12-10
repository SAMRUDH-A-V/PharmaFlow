import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { clearAIChatStorage, getAIChatStorageKey } from '../services/aiChatStorage';

const RoleContext = createContext();

function normalizeUser(user) {
  if (!user || !['wholesaler', 'retailer'].includes(user.role)) return null;
  return {
    id: user.id || user._id,
    name: user.name || '',
    email: user.email || '',
    role: user.role,
    businessName: user.businessName || '',
    phone: user.phone || '',
    address: user.address || ''
  };
}

export function RoleProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('pharmaflow_token') || null);
  const [user, setUser] = useState(() => {
    try {
      return normalizeUser(JSON.parse(localStorage.getItem('pharmaflow_user') || 'null'));
    } catch (_error) {
      return null;
    }
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const role = user ? user.role : null;

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem('pharmaflow_token');
    if (!storedToken) {
      localStorage.removeItem('pharmaflow_role');
      localStorage.removeItem('pharmaflow_user');
      setToken(null);
      setUser(null);
      setIsAuthLoading(false);
      return () => { active = false; };
    }

    apiRequest('auth/me', { redirectOnUnauthorized: false })
      .then(result => {
        const currentUser = normalizeUser(result.user);
        if (!currentUser) throw new Error('The server returned an invalid user profile.');
        if (active) {
          setToken(storedToken);
          setUser(currentUser);
          localStorage.setItem('pharmaflow_role', currentUser.role);
          localStorage.setItem('pharmaflow_user', JSON.stringify(currentUser));
        }
      })
      .catch(error => {
        if (!active) return;
        if (error.status === 401) {
          setToken(null);
          setUser(null);
          localStorage.removeItem('pharmaflow_role');
          localStorage.removeItem('pharmaflow_user');
        }
      })
      .finally(() => {
        if (active) setIsAuthLoading(false);
      });

    return () => { active = false; };
  }, []);

  const login = (accessToken, apiUser) => {
    const currentUser = normalizeUser(apiUser);
    if (!accessToken || !currentUser || !currentUser.id) {
      throw new Error('The server returned an incomplete login session.');
    }
    setToken(accessToken);
    setUser(currentUser);
    setIsAuthLoading(false);
    localStorage.setItem('pharmaflow_role', currentUser.role);
    localStorage.setItem('pharmaflow_token', accessToken);
    localStorage.setItem('pharmaflow_user', JSON.stringify(currentUser));
  };

  const updateUser = apiUser => {
    const currentUser = normalizeUser(apiUser);
    if (!currentUser || !currentUser.id || !user || currentUser.id !== user.id) {
      throw new Error('The server returned a profile for a different account.');
    }
    setUser(currentUser);
    localStorage.setItem('pharmaflow_role', currentUser.role);
    localStorage.setItem('pharmaflow_user', JSON.stringify(currentUser));
    return currentUser;
  };

  const logout = () => {
    const chatStorageKey = getAIChatStorageKey(user);
    clearAIChatStorage(chatStorageKey);
    setToken(null);
    setUser(null);
    setIsAuthLoading(false);
    localStorage.removeItem('pharmaflow_role');
    localStorage.removeItem('pharmaflow_token');
    localStorage.removeItem('pharmaflow_user');
  };

  return (
    <RoleContext.Provider value={{ role, user, token, isAuthLoading, login, updateUser, logout }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  return useContext(RoleContext);
}

