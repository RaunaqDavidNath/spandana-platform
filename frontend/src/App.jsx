import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/Layout/MainLayout';

// Pages
import { Login } from './pages/Login';

// Patient Pages
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { PatientAppointments } from './pages/patient/PatientAppointments';
import { PatientRecords } from './pages/patient/PatientRecords';

// Doctor Pages
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorPatients } from './pages/doctor/DoctorPatients';
import { PatientDetail } from './pages/doctor/PatientDetail';

// Manager Pages
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { UserManagement } from './pages/manager/UserManagement';

import { NewScreening } from './pages/staff/NewScreening';

import './styles/theme.css';

// Helper component for intelligent root redirect
function RootRedirect() {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role === 'PATIENT') return <Navigate to="/patient/dashboard" replace />;
  if (currentUser.role === 'DOCTOR') return <Navigate to="/doctor/dashboard" replace />;
  if (currentUser.role === 'SYSTEM_MANAGER') return <Navigate to="/manager/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

export function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#005A9C',
          colorSuccess: '#00A896',
          colorError: '#D90429',
          colorBgLayout: '#F4F7F6',
          fontFamily: 'Inter, system-ui, sans-serif',
          borderRadius: 8,
          fontSize: 14
        },
        components: {
          Button: {
            colorPrimary: '#005A9C',
            fontWeight: 600
          },
          Card: {
            boxShadowSecondary: '0 2px 8px rgba(16, 24, 40, 0.06)'
          }
        }
      }}
    >
      {/* AntdApp supplies the context that message/Modal.useApp() hooks need,
          so toasts and dialogs inherit the theme above. */}
      <AntdApp>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Root Route Redirect */}
              <Route path="/" element={<RootRedirect />} />

              {/* Public Authentication Route */}
              <Route path="/login" element={<Login />} />

              {/* Protected Routes wrapped in MainLayout */}
              <Route element={<MainLayout />}>
                {/* Patient Portal */}
                <Route
                  path="/patient/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['PATIENT']}>
                      <PatientDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/patient/appointments"
                  element={
                    <ProtectedRoute allowedRoles={['PATIENT']}>
                      <PatientAppointments />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/patient/records"
                  element={
                    <ProtectedRoute allowedRoles={['PATIENT']}>
                      <PatientRecords />
                    </ProtectedRoute>
                  }
                />

                {/* Doctor Portal */}
                <Route
                  path="/doctor/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['DOCTOR']}>
                      <DoctorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/patients"
                  element={
                    <ProtectedRoute allowedRoles={['DOCTOR']}>
                      <DoctorPatients />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/patient/:id"
                  element={
                    <ProtectedRoute allowedRoles={['DOCTOR']}>
                      <PatientDetail />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/screening"
                  element={
                    <ProtectedRoute allowedRoles={['SYSTEM_MANAGER', 'DOCTOR']}>
                      <NewScreening />
                    </ProtectedRoute>
                  }
                />

                {/* System Manager Portal */}
                <Route
                  path="/manager/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['SYSTEM_MANAGER']}>
                      <ManagerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/manager/users"
                  element={
                    <ProtectedRoute allowedRoles={['SYSTEM_MANAGER']}>
                      <UserManagement />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Catch-all redirect */}
              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;
