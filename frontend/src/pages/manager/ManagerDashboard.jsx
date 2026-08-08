import React from 'react';
import { Row, Col, Card, Typography, Tag, Button, Table, Space } from 'antd';
import { Users, UserCheck, Calendar, ShieldAlert, Activity, ArrowRight, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const { Title, Text, Paragraph } = Typography;

export const ManagerDashboard = () => {
  const { currentUser } = useAuth();
  const { patients, doctors, appointments, emergencyAlerts, resolveEmergencyAlert } = useData();
  const navigate = useNavigate();

  const activePatientsCount = patients.length;
  const activeDoctorsCount = doctors.filter((d) => d.status === 'Active').length;
  const pendingAppointmentsCount = appointments.filter((a) => a.status === 'PENDING').length;
  const activeEmergencies = emergencyAlerts.filter((e) => e.status === 'ACTIVE');

  const emergencyColumns = [
    {
      title: 'Timestamp',
      dataIndex: 'triggeredAt',
      key: 'triggeredAt',
      render: (t) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{t}</Text>
    },
    {
      title: 'Patient Name & ID',
      dataIndex: 'patientName',
      key: 'patientName',
      render: (name, record) => (
        <div>
          <Text strong style={{ color: '#D90429' }}>{name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 11 }}>{record.patientId}</Text>
        </div>
      )
    },
    {
      title: 'Assigned TMD Specialist',
      dataIndex: 'assignedDoctor',
      key: 'assignedDoctor'
    },
    {
      title: 'Location / Suite',
      dataIndex: 'location',
      key: 'location',
      render: (loc) => <Tag color="volcano">{loc}</Tag>
    },
    {
      title: 'Emergency Reason',
      dataIndex: 'reason',
      key: 'reason'
    },
    {
      title: 'Status Action',
      key: 'status',
      render: (_, record) => (
        record.status === 'ACTIVE' ? (
          <Button
            type="primary"
            danger
            size="small"
            icon={<CheckCircle size={14} />}
            onClick={() => resolveEmergencyAlert(record.id)}
          >
            Mark Resolved
          </Button>
        ) : (
          <Tag color="green">RESOLVED</Tag>
        )
      )
    }
  ];

  return (
    <div>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Global Control Center & TMD Analytics</Title>
          <Text type="secondary">System Operations Oversight: <strong>{currentUser?.name || 'ANKUSH'}</strong> • Craniofacial Diagnostic Pipeline</Text>
        </div>

        <Button
          type="primary"
          icon={<Users size={16} />}
          onClick={() => navigate('/manager/users')}
          size="large"
        >
          User Provisioning & Doctor-Patient Matrix
        </Button>
      </div>

      {/* 4 KPIs */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>TOTAL ACTIVE PATIENTS</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#005A9C' }}>{activePatientsCount}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#E6F0FA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={24} color="#005A9C" />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>ATTENDING SPECIALISTS</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#00A896' }}>{activeDoctorsCount}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#E6F6F4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <UserCheck size={24} color="#00A896" />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>PENDING APPOINTMENTS</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#D97706' }}>{pendingAppointmentsCount}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar size={24} color="#D97706" />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card" style={{ border: activeEmergencies.length > 0 ? '2px solid #D90429' : '1px solid #E4E7EC' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12, color: activeEmergencies.length > 0 ? '#D90429' : undefined }}>ACTIVE EMERGENCY ALERTS</Text>
                <Title level={2} style={{ margin: '4px 0 0 0', color: '#D90429' }}>{activeEmergencies.length}</Title>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#FFE6E6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={24} color="#D90429" />
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Real-time Emergency Monitor Stream */}
      <Card
        className="metric-card"
        title={
          <Space>
            <ShieldAlert size={18} color="#D90429" />
            <span style={{ fontWeight: 600 }}>Real-Time Emergency & Spasm Monitor Stream</span>
          </Space>
        }
        extra={
          <Button type="link" onClick={() => navigate('/manager/users')}>
            Full Control Log <ArrowRight size={14} />
          </Button>
        }
      >
        <Table
          dataSource={emergencyAlerts}
          columns={emergencyColumns}
          rowKey="id"
          pagination={false}
          size="middle"
        />
      </Card>
    </div>
  );
};
