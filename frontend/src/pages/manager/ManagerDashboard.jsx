import React from 'react';
import { Row, Col, Card, Typography, Tag, Button, Table, Space, Alert, Spin, Progress, App as AntdApp } from 'antd';
import {
  Users, Stethoscope, UserX, CalendarOff, ShieldAlert, ArrowRight, CheckCircle, CalendarClock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useAuth } from '../../context/AuthContext';
import { useManagerData } from '../../hooks/useManagerData';

const { Title, Text } = Typography;

const formatVisit = (iso) => dayjs(iso).format('ddd, D MMM · h:mm A');

const StatCard = ({ label, value, color, background, icon: Icon, highlight }) => (
  <Card
    className="metric-card"
    style={highlight ? { border: '2px solid #D90429' } : undefined}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <Text type="secondary" style={{ fontSize: 12 }}>{label}</Text>
        <Title level={2} style={{ margin: '4px 0 0 0', color }}>{value}</Title>
      </div>
      <div style={{ width: 44, height: 44, borderRadius: 10, background, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={24} color={color} />
      </div>
    </div>
  </Card>
);

export const ManagerDashboard = () => {
  const { message } = AntdApp.useApp();
  const { currentUser } = useAuth();
  const { overview, patients, doctors, appointments, emergencies, loading, error, resolveEmergency } = useManagerData();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#667085' }}>Loading overview...</div>
      </div>
    );
  }

  if (error) {
    return <Alert type="error" showIcon message="Could not load dashboard" description={error} />;
  }

  const activeEmergencies = emergencies.filter((e) => e.status === 'ACTIVE');
  const upcoming = appointments
    .filter((a) => ['PENDING', 'ACCEPTED'].includes(a.status) && dayjs(a.appointment_date).isAfter(dayjs()))
    .slice(0, 6);
  const busiest = Math.max(1, ...doctors.map((d) => d.patient_count));

  const emergencyColumns = [
    {
      title: 'Time',
      dataIndex: 'triggered_at',
      key: 'triggered_at',
      render: (t) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{formatVisit(t)}</Text>,
    },
    {
      title: 'Patient',
      key: 'patient',
      render: (_, a) => (
        <div>
          <Text strong style={{ color: '#D90429' }}>{a.patient_name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
            {a.location || 'Location unknown'}
          </Text>
        </div>
      ),
    },
    {
      title: 'Doctor',
      dataIndex: 'assigned_doctor_name',
      key: 'doctor',
      render: (name) => name || <Text type="secondary">Not assigned</Text>,
    },
    { title: 'Reason', dataIndex: 'reason', key: 'reason' },
    {
      title: '',
      key: 'action',
      render: (_, a) =>
        a.status === 'ACTIVE' ? (
          <Button
            type="primary"
            danger
            size="small"
            icon={<CheckCircle size={14} />}
            onClick={async () => {
              const { ok, error: err } = await resolveEmergency(a.id);
              ok ? message.success('Alert resolved.') : message.error(err);
            }}
          >
            Mark resolved
          </Button>
        ) : (
          <Tag color="green">Resolved</Tag>
        ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Front Desk Overview</Title>
          <Text type="secondary">
            Today at a glance — {currentUser?.name || 'Manager'}
          </Text>
        </div>
        <Button type="primary" size="large" icon={<Users size={16} />} onClick={() => navigate('/manager/users')}>
          Go to Assignment Desk
        </Button>
      </div>

      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard label="PATIENTS" value={patients.length} color="#005A9C" background="#E6F0FA" icon={Users} />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            label="DOCTORS ON STAFF"
            value={overview?.active_doctors ?? doctors.length}
            color="#00A896"
            background="#E6F6F4"
            icon={Stethoscope}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            label="NEED A DOCTOR"
            value={overview?.unassigned_patients ?? 0}
            color="#D97706"
            background="#FEF3C7"
            icon={UserX}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            label="NO VISIT BOOKED"
            value={overview?.unscheduled_patients ?? 0}
            color="#D97706"
            background="#FEF3C7"
            icon={CalendarOff}
          />
        </Col>
      </Row>

      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {/* Upcoming visits */}
        <Col xs={24} lg={14}>
          <Card
            className="metric-card"
            title={<Space><CalendarClock size={18} color="#005A9C" /><span style={{ fontWeight: 600 }}>Next appointments</span></Space>}
            extra={<Button type="link" onClick={() => navigate('/manager/users')}>Book a visit <ArrowRight size={14} /></Button>}
          >
            {upcoming.length === 0 ? (
              <Text type="secondary">No upcoming visits booked.</Text>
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
                    <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                      {a.doctor_name} · {a.appointment_type}
                    </Text>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Text strong style={{ fontSize: 13 }}>{formatVisit(a.appointment_date)}</Text>
                    <Tag
                      color={a.status === 'ACCEPTED' ? 'green' : 'orange'}
                      style={{ display: 'block', marginTop: 4, marginInlineEnd: 0 }}
                    >
                      {a.status === 'ACCEPTED' ? 'Confirmed' : 'Awaiting doctor'}
                    </Tag>
                  </div>
                </div>
              ))
            )}
          </Card>
        </Col>

        {/* Doctor workload */}
        <Col xs={24} lg={10}>
          <Card
            className="metric-card"
            title={<Space><Stethoscope size={18} color="#00A896" /><span style={{ fontWeight: 600 }}>Doctor workload</span></Space>}
          >
            {doctors.map((d) => (
              <div key={d.id} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <div>
                    <Text strong>{d.full_name}</Text>
                    {!d.is_active && <Tag color="red" style={{ marginLeft: 8 }}>Deactivated</Tag>}
                    <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{d.specialization}</Text>
                  </div>
                  <Text strong style={{ whiteSpace: 'nowrap' }}>
                    {d.patient_count} patient{d.patient_count === 1 ? '' : 's'}
                  </Text>
                </div>
                <Progress
                  percent={Math.round((d.patient_count / busiest) * 100)}
                  showInfo={false}
                  strokeColor="#00A896"
                  size="small"
                />
              </div>
            ))}
          </Card>
        </Col>
      </Row>

      <Card
        className="metric-card"
        style={activeEmergencies.length > 0 ? { border: '2px solid #D90429' } : undefined}
        title={
          <Space>
            <ShieldAlert size={18} color="#D90429" />
            <span style={{ fontWeight: 600 }}>
              Emergency alerts {activeEmergencies.length > 0 && `(${activeEmergencies.length} active)`}
            </span>
          </Space>
        }
        extra={<Button type="link" onClick={() => navigate('/manager/users')}>Full log <ArrowRight size={14} /></Button>}
      >
        <Table
          dataSource={emergencies}
          columns={emergencyColumns}
          rowKey="id"
          pagination={false}
          size="middle"
          locale={{ emptyText: 'No emergency alerts.' }}
        />
      </Card>
    </div>
  );
};
