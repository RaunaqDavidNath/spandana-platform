import React, { useState } from 'react';
import { Modal, Button, Alert, Typography, Input, App as AntdApp } from 'antd';
import { AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { patientApi } from '../../api/client';

const { Title, Text, Paragraph } = Typography;

/**
 * Patients only. Raising an alert writes a real record the clinic can see —
 * previously this posted to a patients-only endpoint from any role, so staff
 * got a 403 and a fake local alert that existed nowhere but their screen.
 */
export const EmergencyModal = ({ open, onCancel, onSent }) => {
  const { message } = AntdApp.useApp();
  const { currentUser } = useAuth();
  const [symptoms, setSymptoms] = useState('');
  const [sending, setSending] = useState(false);
  const [sentAlert, setSentAlert] = useState(null);

  const handleSend = async () => {
    setSending(true);
    try {
      const alert = await patientApi.raiseEmergency(
        symptoms.trim() || 'Patient asked for urgent help'
      );
      setSentAlert(alert);
      onSent?.();
      message.success('Your clinic has been told. Help is on the way.');
    } catch (err) {
      message.error(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setSymptoms('');
    setSentAlert(null);
    onCancel();
  };

  return (
    <Modal open={open} onCancel={handleClose} footer={null} centered width={520} destroyOnHidden>
      {!sentAlert ? (
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div
            style={{
              width: 70, height: 70, borderRadius: '50%', backgroundColor: '#FFE6E6',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px auto', border: '2px solid #D90429'
            }}
          >
            <ShieldAlert size={38} color="#D90429" />
          </div>

          <Title level={3} style={{ color: '#D90429', marginBottom: 8 }}>
            Ask for urgent help
          </Title>

          <Paragraph type="secondary" style={{ fontSize: 14 }}>
            This tells your doctor{currentUser?.assigned_doctor_name ? ` (${currentUser.assigned_doctor_name})` : ''}{' '}
            and the clinic front desk straight away that you need help now.
          </Paragraph>

          <div style={{ textAlign: 'left', margin: '20px 0' }}>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              What is happening? (optional)
            </Text>
            <Input.TextArea
              rows={3}
              placeholder="e.g. My jaw has locked and I cannot open my mouth"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
          </div>

          <Alert
            message="Use this only if you need help right now"
            description="For anything that can wait, book an appointment instead."
            type="warning"
            showIcon
            style={{ marginBottom: 20, textAlign: 'left' }}
          />

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button onClick={handleClose} size="large">Cancel</Button>
            <Button
              type="primary"
              danger
              size="large"
              loading={sending}
              icon={<AlertTriangle size={18} />}
              onClick={handleSend}
            >
              Send alert now
            </Button>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div
            style={{
              width: 70, height: 70, borderRadius: '50%', backgroundColor: '#E6F6F4',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px auto', border: '2px solid #00A896'
            }}
          >
            <CheckCircle size={40} color="#00A896" />
          </div>

          <Title level={3} style={{ color: '#00A896', marginBottom: 8 }}>
            Your clinic has been told
          </Title>

          <Alert
            message="Your doctor and the front desk can see this now"
            description={
              <div style={{ textAlign: 'left' }}>
                <p style={{ margin: '4px 0' }}>
                  <strong>What you said:</strong> {sentAlert.reason}
                </p>
                <p style={{ margin: '4px 0' }}>
                  Stay where you are if you can. Someone will reach you shortly.
                </p>
              </div>
            }
            type="success"
            showIcon
            style={{ marginBottom: 20, textAlign: 'left' }}
          />

          <Button type="primary" size="large" block onClick={handleClose}>
            Close
          </Button>
        </div>
      )}
    </Modal>
  );
};
