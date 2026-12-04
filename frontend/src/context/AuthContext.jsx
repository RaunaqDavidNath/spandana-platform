import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem('spandana_user');
    const savedToken = localStorage.getItem('spandana_token');
    if (savedUser && savedToken) {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        // ignore
      }
    }
    localStorage.removeItem('spandana_role');
    localStorage.removeItem('spandana_user');
    localStorage.removeItem('spandana_token');
    return null;
  });

  const [token, setToken] = useState(() => localStorage.getItem('spandana_token') || null);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('spandana_role', currentUser.role);
      localStorage.setItem('spandana_user', JSON.stringify(currentUser));
      if (token) {
        localStorage.setItem('spandana_token', token);
      }
    } else {
      localStorage.removeItem('spandana_role');
      localStorage.removeItem('spandana_user');
      localStorage.removeItem('spandana_token');
    }
  }, [currentUser, token]);

  const login = async (email, password) => {
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const res = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      if (res.ok) {
        const data = await res.json();
        const userObj = {
          id: data.user_id,
          user_id: data.user_id,
          name: data.full_name || email,
          email,
          role: data.role,
        };
        // Persist synchronously: the redirect after login mounts pages that read
        // the token from localStorage immediately, before the state effect runs.
        localStorage.setItem('spandana_token', data.access_token);
        localStorage.setItem('spandana_role', userObj.role);
        localStorage.setItem('spandana_user', JSON.stringify(userObj));
        setCurrentUser(userObj);
        setToken(data.access_token);
        return { success: true, user: userObj };
      } else {
        const errorData = await res.json().catch(() => ({}));
        return { success: false, error: errorData.detail || 'Authentication failed' };
      }
    } catch (err) {
      return { success: false, error: 'Cannot reach the server. Is the backend running on port 8000?' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem('spandana_role');
    localStorage.removeItem('spandana_user');
    localStorage.removeItem('spandana_token');
  };

  return (
    <AuthContext.Provider value={{ currentUser, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
