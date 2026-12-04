import React, { useState } from 'react';
import { Layout, Button, Space } from 'antd';
import { Outlet, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { EmergencyModal } from '../Modals/EmergencyModal';
import { useAuth } from '../../context/AuthContext';
import { useAlerts } from '../../hooks/useAlerts';

const { Content } = Layout;

export const MainLayout = () => {
  const { currentUser } = useAuth();
  const { activeAlerts, reload: reloadAlerts } = useAlerts();
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const navigate = useNavigate();

  const isStaff = currentUser?.role !== 'PATIENT';
  const latest = activeAlerts[0];

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#F4F7F6' }}>
      <AppHeader
        onOpenEmergencyModal={() => setIsEmergencyModalOpen(true)}
        activeAlertCount={activeAlerts.length}
      />

      <Layout>
        <AppSidebar />

        <Content style={{ padding: '24px 32px', maxWidth: 1400, margin: '0 auto', width: '100%' }}>
          {/* Staff-only banner: someone needs help right now. */}
          {isStaff && latest && (
            <div className="emergency-banner">
              <Space size="large" style={{ alignItems: 'center' }}>
                <ShieldAlert size={26} style={{ animation: 'bounce 1s infinite' }} />
                <div>
                  <strong style={{ fontSize: 16 }}>
                    {activeAlerts.length === 1
                      ? `${latest.patient_name} needs urgent help`
                      : `${activeAlerts.length} patients need urgent help`}
                  </strong>
                  <div style={{ fontSize: 13, opacity: 0.9 }}>
                    {latest.patient_name}
                    {latest.location ? ` · ${latest.location}` : ''} — {latest.reason}
                  </div>
                </div>
              </Space>

              <Button
                type="default"
                size="middle"
                style={{ backgroundColor: '#fff', color: '#D90429', fontWeight: 600, border: 'none' }}
                onClick={() =>
                  navigate(
                    currentUser?.role === 'SYSTEM_MANAGER'
                      ? '/manager/users'
                      : '/doctor/dashboard'
                  )
                }
                icon={<ArrowRight size={16} />}
              >
                See details
              </Button>
            </div>
          )}

          <Outlet />
        </Content>
      </Layout>

      <EmergencyModal
        open={isEmergencyModalOpen}
        onCancel={() => setIsEmergencyModalOpen(false)}
        onSent={reloadAlerts}
      />
    </Layout>
  );
};
