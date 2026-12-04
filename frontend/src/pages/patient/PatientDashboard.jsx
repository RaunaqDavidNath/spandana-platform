import React from 'react';
import { Card, Typography, Button, Spin, Alert, List, Tag, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { patientApi } from '../../api/client';
import { useLoad } from '../../hooks/useLoad';
import { ScreeningResults } from '../../components/Screening';

const { Title, Text } = Typography;

const loadDashboard = async () => {
  const [dashboard, screenings] = await Promise.all([patientApi.getDashboard(), patientApi.getScreenings()]);
  return { ...dashboard, screenings };
};

export const PatientDashboard = () => {
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(loadDashboard);

  if (loading) return <Spin size="large" />;
  if (!data) return <Alert type="error" showIcon message="Could not load your dashboard" description={error} />;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Title level={2} style={{ margin: 0 }}>Welcome, {data.patient.full_name}</Title>

      <ScreeningResults screenings={data.screenings} />

      <Card
        className="metric-card"
        title="Upcoming appointments"
        extra={<Button type="link" onClick={() => navigate('/patient/appointments')}>View or book</Button>}
      >
        <List
          dataSource={data.upcoming_appointments}
          locale={{ emptyText: <Text type="secondary">No upcoming appointments.</Text> }}
          renderItem={(a) => (
            <List.Item extra={<Tag color={a.status === 'ACCEPTED' ? 'green' : 'gold'}>{a.status}</Tag>}>
              <List.Item.Meta
                title={`${a.appointment_type || 'Visit'} with ${a.doctor_name || 'your doctor'}`}
                description={dayjs(a.appointment_date).format('D MMM YYYY, h:mm A')}
              />
            </List.Item>
          )}
        />
      </Card>
    </Space>
  );
};
