import React from 'react';
import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  FileText,
  Users,
  ShieldAlert,
  UserCheck,
  Activity
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const { Sider } = Layout;

export const AppSidebar = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!currentUser) return null;

  const role = currentUser.role;

  let menuItems = [];

  if (role === 'PATIENT') {
    menuItems = [
      {
        key: '/patient/dashboard',
        icon: <LayoutDashboard size={18} />,
        label: 'My Dashboard'
      },
      {
        key: '/patient/appointments',
        icon: <Calendar size={18} />,
        label: 'Appointments'
      },
      {
        key: '/patient/records',
        icon: <FileText size={18} />,
        label: 'Medical Records'
      }
    ];
  } else if (role === 'DOCTOR') {
    menuItems = [
      {
        key: '/doctor/dashboard',
        icon: <LayoutDashboard size={18} />,
        label: 'My Day'
      },
      {
        key: '/doctor/patients',
        icon: <Users size={18} />,
        label: 'My Patients'
      },
      { key: '/screening', icon: <Activity size={18} />, label: 'New Screening' }
    ];
  } else if (role === 'SYSTEM_MANAGER') {
    menuItems = [
      {
        key: '/manager/dashboard',
        icon: <LayoutDashboard size={18} />,
        label: 'Overview'
      },
      {
        key: '/manager/users',
        icon: <UserCheck size={18} />,
        label: 'Assignment Desk'
      },
      { key: '/screening', icon: <Activity size={18} />, label: 'New Screening' }
    ];
  }

  return (
    <Sider
      width={240}
      theme="light"
      style={{
        borderRight: '1px solid #E4E7EC',
        minHeight: 'calc(100vh - 68px)',
        backgroundColor: '#FFFFFF'
      }}
    >
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #F2F4F7' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#98A2B3', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
          {role.replace('_', ' ')} MENU
        </span>
      </div>
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
        style={{ borderRight: 0, paddingTop: 8, fontSize: 14 }}
      />
    </Sider>
  );
};
