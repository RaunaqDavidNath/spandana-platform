import React, { useState } from 'react';
import { Layout, Alert, Button, Space } from 'antd';
import { Outlet, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { EmergencyModal } from '../Modals/EmergencyModal';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const { Content } = Layout;

export const MainLayout = () => {
  const { currentUser } = useAuth();
  const { emergencyAlerts } = useData();
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const navigate = useNavigate();

  const activeAlerts = emergencyAlerts.filter((a) => a.status === 'ACTIVE');

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#F4F7F6' }}>
      <AppHeader onOpenEmergencyModal={() => setIsEmergencyModalOpen(true)} />

      <Layout>
        <AppSidebar />

        <Content style={{ padding: '24px 32px', maxWidth: 1400, margin: '0 auto', width: '100%' }}>
          {/* Active Emergency Broadcast Banner for Doctor / System Manager */}
          {activeAlerts.length > 0 && currentUser?.role !== 'PATIENT' && (
            <div className="emergency-banner">
              <Space size="large" style={{ alignItems: 'center' }}>
                <ShieldAlert size={26} style={{ animation: 'bounce 1s infinite' }} />
                <div>
                  <strong style={{ fontSize: 16 }}>CRITICAL ALERT: {activeAlerts.length} Active Emergency Request(s) Broadcasted!</strong>
                  <div style={{ fontSize: 13, opacity: 0.9 }}>
                    Latest: Patient {activeAlerts[0].patientName} ({activeAlerts[0].location}) - {activeAlerts[0].reason}
                  </div>
                </div>
              </Space>

              <Button
                type="default"
                size="middle"
                style={{ backgroundColor: '#fff', color: '#D90429', fontWeight: 600, border: 'none' }}
                onClick={() => {
                  if (currentUser?.role === 'SYSTEM_MANAGER') {
                    navigate('/manager/users');
                  } else {
                    navigate('/doctor/dashboard');
                  }
                }}
                icon={<ArrowRight size={16} />}
              >
                View Emergency Log
              </Button>
            </div>
          )}

          <Outlet />
        </Content>
      </Layout>

      <EmergencyModal
        open={isEmergencyModalOpen}
        onCancel={() => setIsEmergencyModalOpen(false)}
      />
    </Layout>
  );
};
