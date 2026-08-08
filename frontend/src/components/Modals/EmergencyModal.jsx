import React, { useState } from 'react';
import { Modal, Button, Alert, Typography, Input, message } from 'antd';
import { AlertTriangle, CheckCircle, ShieldAlert, Radio } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const { Title, Text, Paragraph } = Typography;

export const EmergencyModal = ({ open, onCancel }) => {
  const { currentUser } = useAuth();
  const { triggerEmergencyAlert } = useData();
  const [symptoms, setSymptoms] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [sentAlertInfo, setSentAlertInfo] = useState(null);

  const handleTriggerEmergency = () => {
    if (!currentUser) return;

    const alertDetails = triggerEmergencyAlert(
      currentUser,
      symptoms.trim() || 'Patient triggered Emergency Panic Escalation'
    );

    setSentAlertInfo(alertDetails);
    setIsSent(true);
    message.error({
      content: '🚨 HIGH PRIORITY: Emergency Alert dispatched to Manager & Doctor!',
      duration: 5
    });
  };

  const handleClose = () => {
    setIsSent(false);
    setSymptoms('');
    setSentAlertInfo(null);
    onCancel();
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      centered
      width={520}
      destroyOnClose
    >
      {!isSent ? (
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: '50%',
              backgroundColor: '#FFE6E6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
              border: '2px solid #D90429'
            }}
          >
            <ShieldAlert size={38} color="#D90429" />
          </div>

          <Title level={3} style={{ color: '#D90429', marginBottom: 8 }}>
            Emergency Escalation Request
          </Title>

          <Paragraph type="secondary" style={{ fontSize: 14 }}>
            Clicking confirm will immediately broadcast an urgent emergency alert flag to your primary doctor ({currentUser?.assigned_doctor_name || 'Assigned Specialist'}) and the System Manager control room.
          </Paragraph>

          <div style={{ textAlign: 'left', margin: '20px 0' }}>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              Describe Emergency Symptoms (Optional):
            </Text>
            <Input.TextArea
              rows={3}
              placeholder="e.g. Severe chest tightness, dizziness, sudden dyspnea..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
          </div>

          <Alert
            message="Immediate Response Team Activated"
            description="Use only for critical or life-threatening symptoms requiring instant medical triage."
            type="error"
            showIcon
            style={{ marginBottom: 20, textAlign: 'left' }}
          />

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button onClick={handleClose} size="large">
              Cancel
            </Button>
            <Button
              type="primary"
              danger
              size="large"
              icon={<AlertTriangle size={18} />}
              className="pulse-emergency-btn"
              onClick={handleTriggerEmergency}
            >
              DISPATCH EMERGENCY ALERT
            </Button>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: '50%',
              backgroundColor: '#E6F6F4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
              border: '2px solid #00A896'
            }}
          >
            <CheckCircle size={40} color="#00A896" />
          </div>

          <Title level={3} style={{ color: '#00A896', marginBottom: 8 }}>
            Alert Dispatched & Active
          </Title>

          <Alert
            message="Alert Sent to Manager & Assigned Doctor"
            description={
              <div>
                <p style={{ margin: '4px 0' }}>
                  <strong>Alert ID:</strong> {sentAlertInfo?.id}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Target Doctor:</strong> {sentAlertInfo?.assignedDoctor}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Status:</strong> <span style={{ color: '#D90429', fontWeight: 600 }}>LIVE BROADCASTING</span>
                </p>
              </div>
            }
            type="success"
            showIcon
            style={{ marginBottom: 20, textAlign: 'left' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#667085', fontSize: 13, marginBottom: 20 }}>
            <Radio size={16} color="#00A896" style={{ animation: 'spin 2s linear infinite' }} />
            <span>Emergency monitor streaming live updates to clinic dashboard...</span>
          </div>

          <Button type="primary" size="large" block onClick={handleClose}>
            Acknowledge & Return to Dashboard
          </Button>
        </div>
      )}
    </Modal>
  );
};
