import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Space, Row, Col, Alert } from 'antd';
import { Activity, ShieldCheck, ShieldAlert, Lock, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Title, Text, Paragraph } = Typography;

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();

  const handleNavigateByRole = (role) => {
    if (role === 'PATIENT') navigate('/patient/dashboard');
    else if (role === 'DOCTOR') navigate('/doctor/dashboard');
    else if (role === 'SYSTEM_MANAGER') navigate('/manager/dashboard');
    else navigate('/');
  };

  const handleFinish = async (values) => {
    setLoading(true);
    setError(null);
    const result = await login(values.email, values.password);
    setLoading(false);
    if (result.success) {
      handleNavigateByRole(result.user.role);
    } else {
      setError(result.error || 'Failed to sign in. Please verify credentials.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F4F7F6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'radial-gradient(circle at 10% 20%, rgba(0, 90, 156, 0.08) 0%, rgba(0, 168, 150, 0.05) 90%)'
      }}
    >
      <div style={{ maxWidth: 900, width: '100%' }}>
        <Row gutter={[32, 32]} align="middle">
          {/* Left Branding */}
          <Col xs={24} md={12}>
            <div style={{ paddingRight: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    backgroundColor: '#005A9C',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0, 90, 156, 0.3)',
                    flexShrink: 0
                  }}
                >
                  <Activity size={28} color="#fff" />
                </div>
                <Title level={2} style={{ margin: 0, color: '#005A9C', letterSpacing: '-0.5px', lineHeight: 1.2 }}>
                  Spandana
                </Title>
              </div>

              <Title level={3} style={{ fontWeight: 600, color: '#1D2939', marginBottom: 12 }}>
                TMJ & Jaw Neuromuscular Health Diagnostics
              </Title>

              <Paragraph type="secondary" style={{ fontSize: 15, marginBottom: 24 }}>
                Multimodal digital pipeline quantifying jaw neuromuscular dysfunction and TMD Risk Scores through sEMG signals, jaw kinematics, and acoustic vibration tracking.
              </Paragraph>

              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <ShieldCheck size={20} color="#00A896" style={{ marginTop: 2 }} />
                  <div>
                    <Text strong>Multimodal Sensor Payloads (sEMG + Kinematics)</Text>
                    <Text type="secondary" style={{ display: 'block', fontSize: 13 }}>
                      Masseter activation RMS, muscle asymmetry %, and max jaw opening ROM.
                    </Text>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <ShieldAlert size={20} color="#D90429" style={{ marginTop: 2 }} />
                  <div>
                    <Text strong>24/7 TMD Emergency & Spasm Triage</Text>
                    <Text type="secondary" style={{ display: 'block', fontSize: 13 }}>
                      Real-time alert dispatch to attending specialist & operations control room.
                    </Text>
                  </div>
                </div>
              </Space>
            </div>
          </Col>

          {/* Right Production Login Card */}
          <Col xs={24} md={12}>
            <Card
              className="glass-panel"
              style={{
                borderRadius: 16,
                boxShadow: '0 10px 30px rgba(0, 90, 156, 0.1)',
                border: '1px solid #E4E7EC',
                padding: '16px 20px'
              }}
            >
              <div style={{ marginBottom: 24, textAlign: 'center' }}>
                <Title level={4} style={{ marginBottom: 4 }}>
                  Spandana Platform Sign In
                </Title>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Enter your credentials to sign in to your account
                </Text>
              </div>

              {error && (
                <Alert
                  message={error}
                  type="error"
                  showIcon
                  style={{ marginBottom: 16 }}
                  closable
                  onClose={() => setError(null)}
                />
              )}

              <Form
                form={form}
                layout="vertical"
                onFinish={handleFinish}
              >
                <Form.Item
                  label="Email Address"
                  name="email"
                  rules={[{ required: true, message: 'Please input your email address!' }]}
                >
                  <Input prefix={<Mail size={16} color="#667085" />} size="large" placeholder="name@domain.com" />
                </Form.Item>

                <Form.Item
                  label="Password"
                  name="password"
                  rules={[{ required: true, message: 'Please input your password!' }]}
                >
                  <Input.Password prefix={<Lock size={16} color="#667085" />} size="large" placeholder="Enter your password" />
                </Form.Item>

                <Button type="primary" htmlType="submit" size="large" block loading={loading} style={{ height: 44, fontSize: 15, marginTop: 8 }}>
                  Sign In to Spandana Platform
                </Button>
              </Form>
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
};
