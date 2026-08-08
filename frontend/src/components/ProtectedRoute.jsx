import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    // Redirect to allowed view for user's active role
    if (currentUser.role === 'PATIENT') return <Navigate to="/patient/dashboard" replace />;
    if (currentUser.role === 'DOCTOR') return <Navigate to="/doctor/dashboard" replace />;
    if (currentUser.role === 'SYSTEM_MANAGER') return <Navigate to="/manager/dashboard" replace />;
  }

  return children;
};
