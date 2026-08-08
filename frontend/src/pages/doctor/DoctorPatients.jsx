import React, { useState } from 'react';
import { Card, Table, Input, Tag, Button, Typography, Space } from 'antd';
import { Search, FileText, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const { Title, Text } = Typography;

export const DoctorPatients = () => {
  const { currentUser } = useAuth();
  const { patients } = useData();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState('');

  const myPatients = patients.filter((p) => p.assignedDoctorId === (currentUser?.id || 'd-201') || p.assignedDoctorName === currentUser?.name)
    .length > 0 ? patients.filter((p) => p.assignedDoctorId === (currentUser?.id || 'd-201') || p.assignedDoctorName === currentUser?.name) : patients;

  const filteredPatients = myPatients.filter((p) =>
    p.name.toLowerCase().includes(searchText.toLowerCase()) ||
    p.id.toLowerCase().includes(searchText.toLowerCase())
  );

  const columns = [
    {
      title: 'Patient ID & Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (text, record) => (
        <div>
          <Text strong style={{ color: '#005A9C', display: 'block', fontSize: 14 }}>{text}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>ID: {record.id} • {record.gender}</Text>
        </div>
      )
    },
    {
      title: 'TMD Risk Score',
      dataIndex: 'tmdRiskScore',
      key: 'tmdRiskScore',
      sorter: (a, b) => a.tmdRiskScore - b.tmdRiskScore,
      render: (score, record) => (
        <div>
          <strong style={{ fontSize: 15, color: score > 70 ? '#D90429' : '#005A9C' }}>{score}/100</strong>
          <Tag color={record.tmdRiskLevel === 'HIGH' ? 'red' : record.tmdRiskLevel === 'MODERATE' ? 'orange' : 'green'} style={{ marginLeft: 8 }}>
            {record.tmdRiskLevel}
          </Tag>
        </div>
      )
    },
    {
      title: 'Max Opening (ROM)',
      dataIndex: 'maxOpeningMm',
      key: 'maxOpeningMm',
      sorter: (a, b) => a.maxOpeningMm - b.maxOpeningMm,
      render: (mm) => <span>{mm} mm</span>
    },
    {
      title: 'sEMG Asymmetry',
      dataIndex: 'asymmetryIndexPercent',
      key: 'asymmetryIndexPercent',
      sorter: (a, b) => a.asymmetryIndexPercent - b.asymmetryIndexPercent,
      render: (pct) => <span>{pct}%</span>
    },
    {
      title: 'Last Session Date',
      dataIndex: 'lastVisit',
      key: 'lastVisit'
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button
          type="primary"
          icon={<Activity size={15} />}
          onClick={() => navigate(`/doctor/patient/${record.id}`)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
        >
          Multimodal History & Uploads
        </Button>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>Assigned Patient Directory</Title>
        <Text type="secondary">Clinical TMD & Neuromuscular directory assigned under {currentUser?.name || 'Dr. Aditi'}.</Text>
      </div>

      <Card className="metric-card">
        <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Input
            prefix={<Search size={16} color="#667085" />}
            placeholder="Filter by Patient Name (Raunaq, Simran, Rahul)..."
            style={{ width: 380 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />

          <Text type="secondary">Showing {filteredPatients.length} Active TMD Patients</Text>
        </div>

        <Table
          dataSource={filteredPatients}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 8 }}
        />
      </Card>
    </div>
  );
};
