import React, { useState } from 'react';
import { Card, Typography, Button, Spin, Alert, Table } from 'antd';
import dayjs from 'dayjs';
import { patientApi } from '../../api/client';
import { useLoad } from '../../hooks/useLoad';
import { ScanPreviewModal } from '../../components/Modals/ScanPreviewModal';

const { Title } = Typography;

export const PatientRecords = () => {
  const { data, loading, error } = useLoad(patientApi.getRecords);
  const [preview, setPreview] = useState(null);

  if (loading) return <Spin size="large" />;
  if (!data) return <Alert type="error" showIcon message="Could not load records" description={error} />;

  return (
    <div>
      <Title level={2} style={{ marginTop: 0 }}>Medical Records</Title>
      <Card className="metric-card">
        <Table
          dataSource={data}
          rowKey="id"
          scroll={{ x: true }}
          locale={{ emptyText: 'No records yet. Your doctor adds them.' }}
          columns={[
            { title: 'Title', dataIndex: 'title' },
            { title: 'Date', dataIndex: 'created_at', render: (d) => dayjs(d).format('D MMM YYYY') },
            { title: 'Doctor notes', dataIndex: 'doctor_notes' },
            { title: '', key: 'open', render: (_, r) => <Button type="link" onClick={() => setPreview(r)}>Open</Button> },
          ]}
        />
      </Card>
      <ScanPreviewModal record={preview} open={Boolean(preview)} onClose={() => setPreview(null)} />
    </div>
  );
};
