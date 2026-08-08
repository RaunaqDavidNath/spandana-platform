import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Tag, Button, List, Space, Alert, Avatar, Progress, Modal, Divider } from 'antd';
import { Calendar, Clock, Pill, MessageSquare, AlertTriangle, Activity, ChevronRight, Zap, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

export const PatientDashboard = () => {
  const { currentUser } = useAuth();
  const { appointments, prescriptions, doctorMessages, medicalRecords, emergencyAlerts, patients } = useData();
  const navigate = useNavigate();

  const patientDetails = patients.find((p) => p.name === currentUser?.name || p.id === currentUser?.id) || patients[0];

  const patientApts = appointments.filter((a) => a.patientId === patientDetails.id);
  const nextAppointment = patientApts.find((a) => a.status === 'ACCEPTED') || patientApts[0];

  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!nextAppointment) return;

    const timer = setInterval(() => {
      const diff = dayjs(nextAppointment.date).diff(dayjs());
      if (diff <= 0) {
        setTimeLeft('Session Active Now');
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${mins}m ${secs}s`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [nextAppointment]);

  const activeAlerts = emergencyAlerts.filter((a) => a.patientId === patientDetails.id && a.status === 'ACTIVE');

  return (
    <div>
      {/* Welcome Banner */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <Title level={2} style={{ margin: 0, color: '#1D2939' }}>
              Welcome back, {patientDetails.name}! 👋
            </Title>
            <Text type="secondary" style={{ fontSize: 14 }}>
              Patient ID: <strong>{patientDetails.id}</strong> • Primary TMD Specialist: <strong>{patientDetails.assignedDoctorName}</strong> • Unit: {patientDetails.location}
            </Text>
          </div>

          <Button
            type="primary"
            icon={<Calendar size={16} />}
            onClick={() => navigate('/patient/appointments')}
            size="large"
          >
            Book TMD Consultation
          </Button>
        </div>
      </div>

      {/* TMD Multimodal Metric Bar */}
      <Card className="metric-card" style={{ marginBottom: 24, background: 'linear-gradient(135deg, #FFFFFF 0%, #F0F7FF 100%)' }}>
        <Row gutter={[20, 20]} align="middle">
          <Col xs={24} sm={8} lg={6}>
            <div style={{ textAlign: 'center', borderRight: '1px solid #E4E7EC', paddingRight: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                TMD RISK SCORE
              </Text>
              <div style={{ fontSize: 32, fontWeight: 700, color: patientDetails.tmdRiskScore > 70 ? '#D90429' : '#005A9C' }}>
                {patientDetails.tmdRiskScore} <span style={{ fontSize: 14, color: '#667085' }}>/ 100</span>
              </div>
              <Tag color={patientDetails.tmdRiskLevel === 'HIGH' ? 'red' : 'orange'}>
                {patientDetails.tmdRiskLevel} SEVERITY
              </Tag>
            </div>
          </Col>

          <Col xs={24} sm={8} lg={6}>
            <div style={{ textAlign: 'center', borderRight: '1px solid #E4E7EC', paddingRight: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                MAX JAW OPENING (ROM)
              </Text>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#1D2939', marginTop: 4 }}>
                {patientDetails.maxOpeningMm} <span style={{ fontSize: 14, color: '#667085' }}>mm</span>
              </div>
              <Text type="secondary" style={{ fontSize: 11 }}>Normal Range: 40.0 - 55.0 mm</Text>
            </div>
          </Col>

          <Col xs={24} sm={8} lg={6}>
            <div style={{ textAlign: 'center', borderRight: '1px solid #E4E7EC', paddingRight: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                sEMG MUSCLE ASYMMETRY
              </Text>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#00A896', marginTop: 4 }}>
                {patientDetails.asymmetryIndexPercent}%
              </div>
              <Text type="secondary" style={{ fontSize: 11 }}>Masseter R: {patientDetails.rightMasseterUv}µV | L: {patientDetails.leftMasseterUv}µV</Text>
            </div>
          </Col>

          <Col xs={24} sm={24} lg={6}>
            <div>
              <Text strong style={{ fontSize: 13, color: '#344054', display: 'block', marginBottom: 6 }}>
                Primary Symptoms:
              </Text>
              <Space wrap size={[4, 6]}>
                {patientDetails.primaryComplaints?.map((c, idx) => (
                  <Tag key={idx} color="processing">{c}</Tag>
                ))}
              </Space>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Emergency Active Alert Banner */}
      {activeAlerts.length > 0 && (
        <Alert
          message="URGENT TMD EMERGENCY ALERT BROADCAST ACTIVE"
          description={`Your SOS alert for ${activeAlerts[0].reason} is actively monitored by ${activeAlerts[0].assignedDoctor} and Operations Control.`}
          type="error"
          showIcon
          icon={<AlertTriangle size={24} />}
          style={{ marginBottom: 24, borderRadius: 10, border: '2px solid #D90429' }}
        />
      )}

      <Row gutter={[24, 24]}>
        {/* Next Appointment Countdown */}
        <Col xs={24} lg={12}>
          <Card
            className="metric-card"
            title={
              <Space>
                <Clock size={18} color="#005A9C" />
                <span style={{ fontSize: 16, fontWeight: 600 }}>Next Scheduled Clinical Session</span>
              </Space>
            }
            extra={
              nextAppointment && (
                <Tag color={nextAppointment.status === 'ACCEPTED' ? 'success' : 'warning'}>
                  {nextAppointment.status}
                </Tag>
              )
            }
            style={{ height: '100%' }}
          >
            {nextAppointment ? (
              <div>
                <div
                  style={{
                    background: 'linear-gradient(135deg, #005A9C 0%, #003A66 100%)',
                    color: '#fff',
                    borderRadius: 12,
                    padding: '20px',
                    marginBottom: 16,
                    boxShadow: '0 4px 14px rgba(0, 90, 156, 0.25)'
                  }}
                >
                  <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    COUNTDOWN TO CLINICAL SESSION
                  </Text>
                  <Title level={2} style={{ color: '#fff', margin: '4px 0 12px 0', fontFamily: 'monospace' }}>
                    {timeLeft || 'Calculating...'}
                  </Title>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar size={42} src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=200" />
                    <div>
                      <strong style={{ fontSize: 15, display: 'block' }}>{nextAppointment.doctorName}</strong>
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>{nextAppointment.specialty}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: '#475467' }}>
                  <span>📅 Session Date: <strong>{dayjs(nextAppointment.date).format('MMMM D, YYYY at h:mm A')}</strong></span>
                  <span>Type: <Tag color="blue">{nextAppointment.type}</Tag></span>
                </div>

                <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
                  <Button
                    block
                    onClick={() => {
                      Modal.info({
                        title: 'Reschedule Request',
                        content: `Reschedule request sent to ${patientDetails.assignedDoctorName} desk.`
                      });
                    }}
                  >
                    Reschedule Request
                  </Button>
                  <Button block type="primary" ghost onClick={() => navigate('/patient/appointments')}>
                    View All Appointments
                  </Button>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '30px 0' }}>
                <Calendar size={40} color="#98A2B3" style={{ marginBottom: 12 }} />
                <Paragraph type="secondary">No upcoming sessions scheduled.</Paragraph>
                <Button type="primary" onClick={() => navigate('/patient/appointments')}>
                  Schedule Session
                </Button>
              </div>
            )}
          </Card>
        </Col>

        {/* Prescribed Neuromuscular Jaw Exercises */}
        <Col xs={24} lg={12}>
          <Card
            className="metric-card"
            title={
              <Space>
                <Pill size={18} color="#00A896" />
                <span style={{ fontSize: 16, fontWeight: 600 }}>Prescribed Therapy & Exercises</span>
              </Space>
            }
            extra={<Tag color="teal">{prescriptions.length} Active Prescriptions</Tag>}
            style={{ height: '100%' }}
          >
            <List
              dataSource={prescriptions}
              renderItem={(item) => (
                <List.Item style={{ padding: '12px 0' }}>
                  <List.Item.Meta
                    avatar={
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          backgroundColor: '#E6F6F4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Pill size={20} color="#00A896" />
                      </div>
                    }
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600 }}>{item.medicine}</span>
                        <Tag color="green">{item.status}</Tag>
                      </div>
                    }
                    description={
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>Routine: {item.dosage}</Text>
                        <div style={{ fontSize: 11, color: '#98A2B3', marginTop: 2 }}>
                          Prescribed by: {item.doctor}
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* Doctor Notes & Action Directives */}
        <Col xs={24} lg={14}>
          <Card
            className="metric-card"
            title={
              <Space>
                <MessageSquare size={18} color="#005A9C" />
                <span style={{ fontSize: 16, fontWeight: 600 }}>Specialist Directives & Action Items</span>
              </Space>
            }
          >
            <List
              dataSource={doctorMessages}
              renderItem={(msg) => (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 8,
                    background: '#F8FAFC',
                    marginBottom: 12,
                    border: '1px solid #EAECF0'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text strong style={{ color: '#005A9C' }}>{msg.sender}</Text>
                    <Text type="secondary" style={{ fontSize: 11 }}>{msg.date}</Text>
                  </div>
                  <Paragraph style={{ margin: 0, fontSize: 13, color: '#344054' }}>
                    {msg.message}
                  </Paragraph>
                  {msg.actionRequired && (
                    <Tag color="processing" style={{ marginTop: 8 }}>
                      Action Required: {msg.actionRequired}
                    </Tag>
                  )}
                </div>
              )}
            />
          </Card>
        </Col>

        {/* Multimodal Session Records */}
        <Col xs={24} lg={10}>
          <Card
            className="metric-card"
            title={
              <Space>
                <Activity size={18} color="#00A896" />
                <span style={{ fontSize: 16, fontWeight: 600 }}>Multimodal Diagnostic Files</span>
              </Space>
            }
            extra={
              <Button type="link" onClick={() => navigate('/patient/records')}>
                View All <ChevronRight size={14} />
              </Button>
            }
          >
            <List
              dataSource={medicalRecords.filter((r) => r.patientId === patientDetails.id)}
              renderItem={(rec) => (
                <List.Item
                  onClick={() => navigate('/patient/records')}
                  style={{ cursor: 'pointer', padding: '10px 0' }}
                >
                  <List.Item.Meta
                    avatar={<Activity size={24} color="#005A9C" />}
                    title={<span style={{ fontSize: 13, fontWeight: 600 }}>{rec.title}</span>}
                    description={<span style={{ fontSize: 11, color: '#667085' }}>{rec.uploadedAt} • {rec.fileType}</span>}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};
