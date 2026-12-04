import React, { useState } from 'react';
import {
  Row, Col, Card, Typography, Tag, Button, Space, Modal, Form,
  Input, DatePicker, Select, Spin, Alert, App as AntdApp
} from 'antd';
import {
  Users, AlertTriangle, CheckCircle, XCircle, Clock, ChevronRight,
  CalendarClock, CalendarPlus, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useAuth } from '../../context/AuthContext';
import { useDoctorData } from '../../hooks/useDoctorData';
import { ScreeningTag } from '../../components/Screening';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const VISIT_TYPES = [
  'Doctor Follow-up',
  'TMD Risk Assessment',
  'Acute TMD Assessment',
  'Routine Neuromuscular Check',
];

const formatVisit = (iso) => dayjs(iso).format('ddd, D MMM · h:mm A');

const StatCard = ({ label, value, color, background, icon: Icon }) => (
  <Card className="metric-card">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <Text type="secondary" style={{ fontSize: 13 }}>{label}</Text>
        <Title level={2} style={{ margin: '4px 0 0 0', color }}>{value}</Title>
      </div>
      <div style={{ width: 44, height: 44, borderRadius: 10, background, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={24} color={color} />
      </div>
    </div>
  </Card>
);

export const DoctorDashboard = () => {
  const { message } = AntdApp.useApp();
  const { currentUser } = useAuth();
  const {
    patients, appointments, emergencies, loading, error, reload,
    bookAppointment, setAppointmentStatus,
  } = useDoctorData();
  const navigate = useNavigate();

  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bookingForm] = Form.useForm();

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#667085' }}>Loading your day...</div>
      </div>
    );
  }

  if (error) {
    return <Alert type="error" showIcon message="Could not load your dashboard" description={error} />;
  }

  const now = dayjs();
  const requests = appointments.filter((a) => a.status === 'PENDING');
  const upcoming = appointments.filter(
    (a) => a.status === 'ACCEPTED' && dayjs(a.appointment_date).isAfter(now)
  );
  const activeEmergencies = emergencies.filter((e) => e.status === 'ACTIVE');

  const handleDecision = async (appointment, status) => {
    const { ok, error: err } = await setAppointmentStatus(appointment.id, status);
    if (!ok) return message.error(err);
    message.success(
      status === 'ACCEPTED'
        ? `Confirmed ${appointment.patient_name} for ${formatVisit(appointment.appointment_date)}.`
        : `Declined ${appointment.patient_name}'s request.`
    );
  };

  const handleBooking = async (values) => {
    setSaving(true);
    const { ok, error: err } = await bookAppointment({
      patient_id: values.patient_id,
      appointment_date: values.appointment_date.toISOString(),
      appointment_type: values.appointment_type,
      symptom_description: values.symptom_description || null,
    });
    setSaving(false);
    if (!ok) return message.error(err);

    const name = patients.find((p) => p.id === values.patient_id)?.full_name || 'Patient';
    message.success(`${name} booked for ${formatVisit(values.appointment_date)}. The front desk can see it too.`);
    setIsBookingOpen(false);
    bookingForm.resetFields();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>My Day</Title>
          <Text type="secondary">
            {currentUser?.name}
            {currentUser?.specialization ? ` · ${currentUser.specialization}` : ''}
          </Text>
        </div>
        <Space>
          <Button icon={<RefreshCw size={15} />} onClick={reload}>Refresh</Button>
          <Button type="primary" size="large" icon={<CalendarPlus size={16} />} onClick={() => setIsBookingOpen(true)}>
            Book a visit
          </Button>
        </Space>
      </div>

      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <StatCard label="MY PATIENTS" value={patients.length} color="#005A9C" background="#E6F0FA" icon={Users} />
        </Col>
        <Col xs={24} sm={8}>
          <StatCard label="WAITING FOR MY REPLY" value={requests.length} color="#D97706" background="#FEF3C7" icon={Clock} />
        </Col>
        <Col xs={24} sm={8}>
          <StatCard label="NEED URGENT HELP" value={activeEmergencies.length} color="#D90429" background="#FFE6E6" icon={AlertTriangle} />
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        {/* Requests awaiting a yes/no */}
        <Col xs={24} lg={14}>
          <Card
            className="metric-card"
            title={<Space><Clock size={18} color="#005A9C" /><span style={{ fontWeight: 600 }}>Requests waiting for you</span></Space>}
            extra={requests.length > 0 ? <Tag color="warning">{requests.length} waiting</Tag> : null}
          >
            {requests.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {requests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      border: '1px solid #E4E7EC', borderRadius: 10, padding: 16, background: '#FAFAFA',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      flexWrap: 'wrap', gap: 12
                    }}
                  >
                    <div>
                      <Space>
                        <Text strong style={{ fontSize: 15 }}>{req.patient_name}</Text>
                        <Tag color="blue">{req.appointment_type}</Tag>
                      </Space>
                      <div style={{ fontSize: 13, color: '#344054', marginTop: 4 }}>
                        Asked for <strong>{formatVisit(req.appointment_date)}</strong>
                      </div>
                      {req.symptom_description && (
                        <Paragraph type="secondary" style={{ margin: '6px 0 0 0', fontSize: 13 }}>
                          “{req.symptom_description}”
                        </Paragraph>
                      )}
                    </div>

                    <Space>
                      <Button
                        type="primary"
                        icon={<CheckCircle size={16} />}
                        style={{ backgroundColor: '#00A896', borderColor: '#00A896' }}
                        onClick={() => handleDecision(req, 'ACCEPTED')}
                      >
                        Accept
                      </Button>
                      <Button danger icon={<XCircle size={16} />} onClick={() => handleDecision(req, 'DECLINED')}>
                        Decline
                      </Button>
                    </Space>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <CheckCircle size={44} color="#00A896" style={{ marginBottom: 12 }} />
                <Paragraph type="secondary">Nothing waiting. You're all caught up.</Paragraph>
              </div>
            )}
          </Card>

          <Card
            className="metric-card"
            style={{ marginTop: 24 }}
            title={<Space><CalendarClock size={18} color="#005A9C" /><span style={{ fontWeight: 600 }}>Confirmed visits coming up</span></Space>}
          >
            {upcoming.length === 0 ? (
              <Text type="secondary">Nothing booked yet.</Text>
            ) : (
              upcoming.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 0', borderBottom: '1px solid #F2F4F7', gap: 12, flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <Text strong>{a.patient_name}</Text>
                    <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{a.appointment_type}</Text>
                  </div>
                  <Text strong style={{ fontSize: 13 }}>{formatVisit(a.appointment_date)}</Text>
                </div>
              ))
            )}
          </Card>
        </Col>

        {/* My patients */}
        <Col xs={24} lg={10}>
          <Card
            className="metric-card"
            title={<Space><Users size={18} color="#005A9C" /><span style={{ fontWeight: 600 }}>My patients</span></Space>}
            extra={<Button type="link" onClick={() => navigate('/doctor/patients')}>See all <ChevronRight size={14} /></Button>}
          >
            {patients.length === 0 ? (
              <Text type="secondary">No patients assigned to you yet. The front desk assigns them.</Text>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {patients.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => navigate(`/doctor/patient/${p.id}`)}
                    style={{
                      padding: 12, borderRadius: 8, border: '1px solid #EAECF0', background: '#FFFFFF',
                      cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8
                    }}
                  >
                    <div>
                      <Text strong style={{ fontSize: 14, display: 'block', color: '#005A9C' }}>{p.full_name}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {[p.blood_group, p.location].filter(Boolean).join(' · ')}
                      </Text>
                    </div>
                    <ScreeningTag screening={p.latest_screening} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          {activeEmergencies.length > 0 && (
            <Card
              className="metric-card"
              style={{ marginTop: 24, border: '2px solid #D90429' }}
              title={<Space><AlertTriangle size={18} color="#D90429" /><span style={{ fontWeight: 600 }}>Needs urgent help</span></Space>}
            >
              {activeEmergencies.map((e) => (
                <div key={e.id} style={{ padding: '8px 0', borderBottom: '1px solid #F2F4F7' }}>
                  <Text strong style={{ color: '#D90429' }}>{e.patient_name}</Text>
                  <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                    {formatVisit(e.triggered_at)}{e.location ? ` · ${e.location}` : ''}
                  </Text>
                  <Text style={{ fontSize: 13 }}>{e.reason}</Text>
                </div>
              ))}
            </Card>
          )}
        </Col>
      </Row>

      {/* Book a visit */}
      <Modal
        open={isBookingOpen}
        onCancel={() => setIsBookingOpen(false)}
        title="Book a visit"
        footer={null}
        destroyOnHidden
      >
        <Form
          form={bookingForm}
          layout="vertical"
          onFinish={handleBooking}
          initialValues={{ appointment_type: 'Doctor Follow-up' }}
          preserve={false}
        >
          <Form.Item name="patient_id" label="Patient" rules={[{ required: true, message: 'Choose a patient' }]}>
            <Select placeholder="Choose one of your patients" size="large">
              {patients.map((p) => (
                <Option key={p.id} value={p.id}>
                  {p.full_name}{p.location ? ` — ${p.location}` : ''}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="appointment_date" label="Date & time" rules={[{ required: true, message: 'Pick a date and time' }]}>
            <DatePicker
              showTime={{ format: 'HH:mm', minuteStep: 15 }}
              format="ddd, D MMM YYYY · HH:mm"
              style={{ width: '100%' }}
              size="large"
              disabledDate={(d) => d && d < dayjs().startOf('day')}
            />
          </Form.Item>

          <Form.Item name="appointment_type" label="Visit type">
            <Select size="large">
              {VISIT_TYPES.map((t) => <Option key={t} value={t}>{t}</Option>)}
            </Select>
          </Form.Item>

          <Form.Item name="symptom_description" label="Reason / note (optional)">
            <Input.TextArea rows={2} placeholder="Why you want to see them" />
          </Form.Item>

          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="This appears on the front desk's screen straight away."
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => setIsBookingOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving}>Confirm booking</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
