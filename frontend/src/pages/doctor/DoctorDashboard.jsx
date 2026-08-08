import React, { useState } from 'react';
import { Row, Col, Card, Typography, Table, Tag, Button, Space, Drawer, Form, Input, DatePicker, Select, message, Badge } from 'antd';
import { Users, Calendar, AlertTriangle, CheckCircle, XCircle, Send, Clock, UserCheck, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export const DoctorDashboard = () => {
  const { currentUser } = useAuth();
  const { patients, appointments, emergencyAlerts, updateAppointmentStatus, bookAppointment } = useData();
  const navigate = useNavigate();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [pushForm] = Form.useForm();

  // Filter doctor's assigned patients & appointments
  const doctorId = currentUser?.id || 'd-201';
  const myPatients = patients.filter((p) => p.assignedDoctorId === doctorId);
  const pendingRequests = appointments.filter((a) => a.doctorId === doctorId && a.status === 'PENDING');
  const activeEmergencies = emergencyAlerts.filter((e) => e.status === 'ACTIVE');

  const handleApprove = (aptId) => {
    updateAppointmentStatus(aptId, 'ACCEPTED');
    message.success('Appointment request approved.');
  };

  const handleReject = (aptId) => {
    updateAppointmentStatus(aptId, 'DECLINED');
    message.warning('Appointment request declined.');
  };

  const handlePushAppointmentSubmit = (values) => {
    const targetPatient = patients.find((p) => p.id === values.patientId);
    if (!targetPatient) return;

    bookAppointment({
      patientId: targetPatient.id,
      patientName: targetPatient.name,
      doctorId: currentUser.id,
      doctorName: currentUser.name,
      specialty: currentUser.specialization,
      date: dayjs(values.date).format('YYYY-MM-DD HH:mm'),
      symptoms: `Physician Initiated Follow-up: ${values.reason}`,
      type: 'Doctor Follow-up Push'
    });

    message.success(`Follow-up invitation dispatched to ${targetPatient.name}`);
    setIsDrawerOpen(false);
    pushForm.resetFields();
  };

  return (
    <div>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Doctor Overview & Request Queue</Title>
          <Text type="secondary">Attending Physician: <strong>{currentUser?.name}</strong> • Specialty: <strong>{currentUser?.specialization}</strong></Text>
        </div>

        <Button
          type="primary"
          icon={<Send size={16} />}
          onClick={() => setIsDrawerOpen(true)}
          size="large"
        >
          Push Appointment Request to Patient
        </Button>
      </div>

      {/* KPI Cards */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13 }}>Assigned Patients</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#005A9C' }}>{myPatients.length}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#E6F0FA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={24} color="#005A9C" />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13 }}>Pending Requests</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#00A896' }}>{pendingRequests.length}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#E6F6F4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Clock size={24} color="#00A896" />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 13 }}>Active Emergencies</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#D90429' }}>{activeEmergencies.length}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#FFE6E6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={24} color="#D90429" />
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        {/* Incoming Appointment Requests Queue */}
        <Col xs={24} lg={14}>
          <Card
            className="metric-card"
            title={
              <Space>
                <Clock size={18} color="#005A9C" />
                <span style={{ fontWeight: 600 }}>Appointment Management Queue</span>
              </Space>
            }
            extra={<Tag color="warning">{pendingRequests.length} Pending</Tag>}
          >
            {pendingRequests.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      border: '1px solid #E4E7EC',
                      borderRadius: 10,
                      padding: 16,
                      background: '#FAFAFA',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Text strong style={{ fontSize: 15, color: '#1D2939' }}>{req.patientName}</Text>
                        <Tag color="blue">{req.type}</Tag>
                      </div>
                      <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                        📅 Requested Time: <strong>{req.date}</strong>
                      </div>
                      <Paragraph type="secondary" style={{ margin: '6px 0 0 0', fontSize: 13 }}>
                        Symptoms: "{req.symptoms}"
                      </Paragraph>
                    </div>

                    <Space>
                      <Button
                        type="primary"
                        icon={<CheckCircle size={16} />}
                        style={{ backgroundColor: '#00A896', borderColor: '#00A896' }}
                        onClick={() => handleApprove(req.id)}
                      >
                        Approve
                      </Button>
                      <Button
                        danger
                        icon={<XCircle size={16} />}
                        onClick={() => handleReject(req.id)}
                      >
                        Reject
                      </Button>
                    </Space>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <CheckCircle size={44} color="#00A896" style={{ marginBottom: 12 }} />
                <Paragraph type="secondary">Queue is clear! No pending appointment requests.</Paragraph>
              </div>
            )}
          </Card>
        </Col>

        {/* Assigned Patients Directory Preview */}
        <Col xs={24} lg={10}>
          <Card
            className="metric-card"
            title={
              <Space>
                <Users size={18} color="#005A9C" />
                <span style={{ fontWeight: 600 }}>My Assigned Patients</span>
              </Space>
            }
            extra={
              <Button type="link" onClick={() => navigate('/doctor/patients')}>
                Full Directory <ChevronRight size={14} />
              </Button>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myPatients.map((patient) => (
                <div
                  key={patient.id}
                  onClick={() => navigate(`/doctor/patient/${patient.id}`)}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid #EAECF0',
                    background: '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'border 0.2s'
                  }}
                >
                  <div>
                    <Text strong style={{ fontSize: 14, display: 'block', color: '#005A9C' }}>{patient.name}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Age: {patient.age} • Blood Group: {patient.bloodGroup} • Location: {patient.location}
                    </Text>
                  </div>
                  <Tag color={patient.status === 'Stable' ? 'green' : 'orange'}>{patient.status}</Tag>
                </div>
              ))}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Appointment Management Drawer (Push Request to Patient) */}
      <Drawer
        title="Push Follow-up Request to Patient"
        placement="right"
        width={420}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        <Form form={pushForm} layout="vertical" onFinish={handlePushAppointmentSubmit}>
          <Form.Item
            name="patientId"
            label="Select Assigned Patient"
            rules={[{ required: true, message: 'Please select a patient' }]}
          >
            <Select placeholder="Choose patient">
              {myPatients.map((p) => (
                <Option key={p.id} value={p.id}>{p.name} ({p.location})</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="date"
            label="Required Consultation Date & Time"
            rules={[{ required: true }]}
            initialValue={dayjs().add(2, 'day')}
          >
            <DatePicker showTime style={{ width: '100%' }} format="YYYY-MM-DD HH:mm" />
          </Form.Item>

          <Form.Item
            name="reason"
            label="Clinical Reason / Instructions for Patient"
            rules={[{ required: true, message: 'Please specify the reason' }]}
          >
            <Input.TextArea rows={4} placeholder="e.g. Urgent review of post-op ECG scans and medication adjustment..." />
          </Form.Item>

          <Button type="primary" htmlType="submit" size="large" block icon={<Send size={16} />}>
            Dispatch Invitation Notification
          </Button>
        </Form>
      </Drawer>
    </div>
  );
};
