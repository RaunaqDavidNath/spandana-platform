import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const DEMO_USERS = [
  {
    role: 'SYSTEM_MANAGER',
    name: 'Ankush',
    email: 'ankush@sample.com',
    password: 'samplemanager',
    age: 22,
    department: 'System Oversight & Ops',
  },
  {
    role: 'SYSTEM_MANAGER',
    name: 'Ankita',
    email: 'ankita@sample.com',
    password: 'samplemanager',
    age: 22,
    department: 'Operations Oversight',
  },
  {
    role: 'DOCTOR',
    name: 'Dr. Aditi',
    email: 'aditi@sample.com',
    password: 'sampledoctor',
    age: 37,
    specialization: 'Radiology & sEMG Diagnostics',
  },
  {
    role: 'DOCTOR',
    name: 'Dr. Krrish',
    email: 'krish@sample.com',
    password: 'sampledoctor',
    age: 42,
    specialization: 'Craniofacial Orthopedics & TMD Specialist',
  },
  {
    role: 'PATIENT',
    name: 'Raunaq',
    email: 'raunaq@sample.com',
    password: 'samplepatient',
    age: 88,
    blood_group: 'B+',
    tmd_risk_level: 'MODERATE',
    tmd_risk_score: 68,
    assigned_doctor_name: 'Dr. Aditi',
  },
  {
    role: 'PATIENT',
    name: 'Simran',
    email: 'simran@sample.com',
    password: 'samplepatient',
    age: 65,
    blood_group: 'A+',
    tmd_risk_level: 'HIGH',
    tmd_risk_score: 84,
    assigned_doctor_name: 'Dr. Krrish',
  },
  {
    role: 'PATIENT',
    name: 'Rahul',
    email: 'rahul@sample.com',
    password: 'samplepatient',
    age: 45,
    blood_group: 'O+',
    tmd_risk_level: 'LOW',
    tmd_risk_score: 32,
    assigned_doctor_name: 'Dr. Aditi',
  },
];

export const MOCK_USERS = {
  PATIENT: DEMO_USERS.find(u => u.email === 'raunaq@sample.com'),
  DOCTOR: DEMO_USERS.find(u => u.email === 'aditi@sample.com'),
  SYSTEM_MANAGER: DEMO_USERS.find(u => u.email === 'ankush@sample.com'),
};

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
        const demoInfo = DEMO_USERS.find(u => u.email === email) || {};
        const userObj = {
          id: data.user_id,
          user_id: data.user_id,
          name: data.full_name || demoInfo.name || email,
          email: email,
          role: data.role,
          token: data.access_token,
          ...demoInfo,
        };
        setCurrentUser(userObj);
        setToken(data.access_token);
        return { success: true, user: userObj };
      } else {
        const errorData = await res.json().catch(() => ({}));
        return { success: false, error: errorData.detail || 'Authentication failed' };
      }
    } catch (err) {
      console.warn('Backend API connection failed, attempting local fallback for demo credentials:', err);
      // Fallback matching demo users if backend is unreachable
      const match = DEMO_USERS.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (match) {
        const fallbackUser = {
          id: `u-${match.name.toLowerCase()}`,
          user_id: `u-${match.name.toLowerCase()}`,
          name: match.name,
          email: match.email,
          role: match.role,
          ...match,
        };
        const fakeToken = `mock-token-${Date.now()}`;
        setCurrentUser(fallbackUser);
        setToken(fakeToken);
        return { success: true, user: fallbackUser };
      }
      return { success: false, error: 'Cannot connect to backend server and invalid fallback credentials.' };
    }
  };

  const switchRole = (roleKey) => {
    const defaultUser = MOCK_USERS[roleKey] || DEMO_USERS[0];
    if (defaultUser) {
      return login(defaultUser.email, defaultUser.password);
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
    <AuthContext.Provider value={{ currentUser, token, login, switchRole, logout, DEMO_USERS }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
