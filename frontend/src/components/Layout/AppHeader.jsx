import React from 'react';
import { Layout, Button, Dropdown, Avatar, Tag, Space, Tooltip, Badge } from 'antd';
import {
  AlertTriangle,
  User,
  LogOut,
  Activity,
  Bell,
  ChevronDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const { Header } = Layout;

export const AppHeader = ({ onOpenEmergencyModal, activeAlertCount = 0 }) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const isPatient = currentUser?.role === 'PATIENT';

  const getRoleBadge = (role) => {
    switch (role) {
      case 'PATIENT':
        return <Tag color="teal" style={{ margin: 0, fontWeight: 600 }}>PATIENT ({currentUser?.name || 'Patient'})</Tag>;
      case 'DOCTOR':
        return <Tag color="processing" style={{ margin: 0, fontWeight: 600 }}>DOCTOR ({currentUser?.name || 'Doctor'})</Tag>;
      case 'SYSTEM_MANAGER':
        return <Tag color="warning" style={{ margin: 0, fontWeight: 600 }}>MANAGER ({currentUser?.name || 'Manager'})</Tag>;
      default:
        return null;
    }
  };

  const userMenu = {
    items: [
      {
        key: 'user-info',
        disabled: true,
        label: (
          <div style={{ padding: '4px 8px', cursor: 'default' }}>
            <div style={{ fontWeight: 600, color: '#1D2939', fontSize: 14, lineHeight: 1.3 }}>{currentUser?.name}</div>
            <div style={{ fontSize: 12, color: '#667085', marginBottom: 6, lineHeight: 1.3 }}>{currentUser?.email}</div>
            <div>{getRoleBadge(currentUser?.role)}</div>
          </div>
        )
      },
      { type: 'divider' },
      {
        key: 'logout',
        danger: true,
        label: (
          <Space onClick={logout} style={{ width: '100%', padding: '4px 0', cursor: 'pointer' }}>
            <LogOut size={16} />
            <span style={{ fontWeight: 500 }}>Log Out</span>
          </Space>
        )
      }
    ]
  };

  return (
    <Header
      className="glass-panel"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: 68,
        borderBottom: '1px solid #E4E7EC'
      }}
    >
      {/* Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, lineHeight: 1.2 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            backgroundColor: '#005A9C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 2px 8px rgba(0, 90, 156, 0.4)',
            flexShrink: 0
          }}
        >
          <Activity size={22} color="#fff" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1.2 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#005A9C', letterSpacing: '-0.5px', lineHeight: 1.2 }}>
            Spandana
          </span>
          <span style={{ fontSize: 11, display: 'block', color: '#667085', lineHeight: 1.2, marginTop: 2 }}>
            TMJ & Neuromuscular Health Platform
          </span>
        </div>
      </div>

      {/* Emergency Button & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Patients RAISE alerts; staff only VIEW them. Two different jobs,
            so they get two visibly different controls. */}
        {isPatient ? (
          <Tooltip title="Only for urgent jaw pain or a locked jaw that needs help now">
            <Button
              type="primary"
              danger
              size="middle"
              className="pulse-emergency-btn"
              icon={<AlertTriangle size={18} />}
              onClick={onOpenEmergencyModal}
              style={{
                height: 40,
                padding: '0 18px',
                borderRadius: 20,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              Get urgent help
            </Button>
          </Tooltip>
        ) : (
          <Tooltip
            title={
              activeAlertCount > 0
                ? `${activeAlertCount} patient${activeAlertCount === 1 ? '' : 's'} need urgent help`
                : 'No patients need urgent help right now'
            }
          >
            <Badge count={activeAlertCount} overflowCount={99}>
              <Button
                size="middle"
                danger={activeAlertCount > 0}
                icon={<Bell size={17} />}
                onClick={() =>
                  navigate(
                    currentUser?.role === 'SYSTEM_MANAGER'
                      ? '/manager/users'
                      : '/doctor/dashboard'
                  )
                }
                style={{
                  height: 40,
                  padding: '0 16px',
                  borderRadius: 20,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 600
                }}
              >
                Urgent alerts
              </Button>
            </Badge>
          </Tooltip>
        )}

        <Dropdown menu={userMenu} trigger={['click']}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: 8
            }}
          >
            <Avatar src={currentUser?.avatar} icon={<User />} size={36} style={{ border: '2px solid #00A896' }} />
            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.2 }}>
              <span style={{ fontWeight: 600, fontSize: 13, color: '#1D2939', lineHeight: 1.2 }}>{currentUser?.name}</span>
              <span style={{ fontSize: 11, color: '#667085', lineHeight: 1.2, marginTop: 2 }}>{currentUser?.email}</span>
            </div>
            <ChevronDown size={14} color="#667085" />
          </div>
        </Dropdown>
      </div>
    </Header>
  );
};
