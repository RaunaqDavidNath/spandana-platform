import React, { useState } from 'react';
import { Card, Table, Input, Tag, Button, Typography, Spin, Alert } from 'antd';
import { Search, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDoctorData } from '../../hooks/useDoctorData';

const { Title, Text } = Typography;

import { ScreeningTag } from '../../components/Screening';

const ageFrom = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  const diff = Date.now() - birth.getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
};

export const DoctorPatients = () => {
  const { currentUser } = useAuth();
  const { patients, loading, error } = useDoctorData();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');

  const filtered = patients.filter((p) =>
    p.full_name.toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: 'Patient',
      key: 'name',
      sorter: (a, b) => a.full_name.localeCompare(b.full_name),
      render: (_, p) => (
        <div>
          <Text strong style={{ color: '#005A9C', display: 'block', fontSize: 14 }}>{p.full_name}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {[ageFrom(p.date_of_birth) && `${ageFrom(p.date_of_birth)} yrs`, p.blood_group, p.location]
              .filter(Boolean).join(' · ')}
          </Text>
        </div>
      ),
    },
    {
      title: 'Latest screening',
      key: 'screening',
      sorter: (a, b) => (a.latest_screening?.score || 0) - (b.latest_screening?.score || 0),
      render: (_, p) => <ScreeningTag screening={p.latest_screening} />,
    },
    {
      title: '',
      key: 'actions',
      render: (_, p) => (
        <Button
          type="primary"
          icon={<Activity size={15} />}
          onClick={() => navigate(`/doctor/patient/${p.id}`)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
        >
          Open notes & scans
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#667085' }}>Loading your patients...</div>
      </div>
    );
  }

  if (error) {
    return <Alert type="error" showIcon message="Could not load your patients" description={error} />;
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>My Patients</Title>
        <Text type="secondary">
          Everyone assigned to {currentUser?.name || 'you'} by the front desk.
        </Text>
      </div>

      <Card className="metric-card">
        <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Input
            prefix={<Search size={16} color="#667085" />}
            placeholder="Search by name..."
            style={{ width: 320 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          <Text type="secondary">{filtered.length} of {patients.length} patients</Text>
        </div>

        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          locale={{ emptyText: 'No patients assigned to you yet. The front desk assigns them.' }}
        />
      </Card>
    </div>
  );
};
