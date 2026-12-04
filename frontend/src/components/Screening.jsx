import React from 'react';
import { Card, Typography, Tag, Alert, Table, Space } from 'antd';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const outOf100 = (value) => Math.round(value * 100);
const formatWhen = (iso) => dayjs(iso).format('D MMM YYYY, h:mm A');

export const ScreeningTag = ({ screening }) =>
  screening ? (
    <Tag color={screening.predicted ? 'red' : 'green'} style={{ fontWeight: 600 }}>
      {screening.predicted ? 'TMD signs' : 'No TMD signs'} · {outOf100(screening.score)}
    </Tag>
  ) : (
    <Text type="secondary">Not screened</Text>
  );

/** Latest result in full, with earlier ones listed below. */
export const ScreeningResults = ({ screenings }) => {
  if (!screenings.length) {
    return (
      <Card className="metric-card">
        <Text type="secondary">No screening results yet.</Text>
      </Card>
    );
  }

  const latest = screenings[0];
  const color = latest.predicted ? '#D90429' : '#00A896';

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card className="metric-card" title="Latest screening" extra={<Text type="secondary">{formatWhen(latest.created_at)}</Text>}>
        <Title level={3} style={{ color, marginTop: 0 }}>
          {latest.predicted ? 'TMD signs detected' : 'No TMD signs detected'}
        </Title>
        <Text>
          Model score <strong>{outOf100(latest.score)}</strong> out of 100. A score of{' '}
          {(latest.threshold * 100).toFixed(1)} or more counts as TMD signs.
        </Text>

        <div style={{ position: 'relative', height: 12, background: '#EAECF0', borderRadius: 6, margin: '16px 0' }}>
          <div style={{ width: `${latest.score * 100}%`, height: '100%', background: color, borderRadius: 6 }} />
          <div
            title="Cut-off"
            style={{ position: 'absolute', left: `${latest.threshold * 100}%`, top: -4, width: 2, height: 20, background: '#1D2939' }}
          />
        </div>

        {latest.warnings.length > 0 && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 12 }}
            message="Notes about this recording"
            description={latest.warnings.join('. ')}
          />
        )}
        <Alert
          type="info"
          showIcon
          message="This is a research tool, not a diagnosis. Please talk to your doctor about the result."
        />
      </Card>

      <Card className="metric-card" title="All screenings">
        <Table
          dataSource={screenings}
          rowKey="id"
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          scroll={{ x: true }}
          columns={[
            { title: 'Date', key: 'date', render: (_, s) => formatWhen(s.created_at) },
            { title: 'Result', key: 'result', render: (_, s) => <ScreeningTag screening={s} /> },
            { title: 'Recording', dataIndex: 'filename', key: 'filename' },
          ]}
        />
      </Card>
    </Space>
  );
};
