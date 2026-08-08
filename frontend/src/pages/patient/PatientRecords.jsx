import React, { useState } from 'react';
import { Card, Row, Col, Typography, Tag, Button, Input, Space, Segmented } from 'antd';
import { FileText, Eye, Download, Search, FileImage, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { ScanPreviewModal } from '../../components/Modals/ScanPreviewModal';

const { Title, Text, Paragraph } = Typography;

export const PatientRecords = () => {
  const { currentUser } = useAuth();
  const { medicalRecords } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [previewRecord, setPreviewRecord] = useState(null);

  const patientFiles = medicalRecords.filter((r) => r.patientId === currentUser?.id);

  const filteredRecords = patientFiles.filter((rec) => {
    const matchesSearch = rec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rec.uploadedBy.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterType === 'ALL') return matchesSearch;
    if (filterType === 'PDF') return matchesSearch && rec.fileType === 'PDF';
    if (filterType === 'SCAN') return matchesSearch && rec.fileType !== 'PDF';
    return matchesSearch;
  });

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>Medical Scans & Prescriptions Gallery</Title>
        <Text type="secondary">Access, inspect, and download your verified hospital scans, ultrasound reports, and laboratory PDFs.</Text>
      </div>

      {/* Controls Bar */}
      <Card className="metric-card" style={{ marginBottom: 24, padding: '4px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <Input
            prefix={<Search size={16} color="#667085" />}
            placeholder="Search scans by title or provider..."
            style={{ width: 320 }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <Segmented
            options={[
              { label: 'All Documents', value: 'ALL' },
              { label: 'PDF Reports', value: 'PDF' },
              { label: 'DICOM/JPEG Scans', value: 'SCAN' }
            ]}
            value={filterType}
            onChange={(val) => setFilterType(val)}
          />
        </div>
      </Card>

      {/* Grid of Medical Records */}
      <Row gutter={[24, 24]}>
        {filteredRecords.map((rec) => {
          const isPdf = rec.fileType === 'PDF';

          return (
            <Col xs={24} sm={12} lg={8} key={rec.id}>
              <Card
                className="metric-card"
                hoverable
                cover={
                  isPdf ? (
                    <div
                      style={{
                        height: 160,
                        backgroundColor: '#F0F5FF',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderBottom: '1px solid #E4E7EC'
                      }}
                    >
                      <FileText size={48} color="#005A9C" />
                      <Tag color="blue" style={{ marginTop: 8 }}>PDF LAB REPORT</Tag>
                    </div>
                  ) : (
                    <div style={{ height: 160, overflow: 'hidden', position: 'relative', backgroundColor: '#000' }}>
                      <img
                        src={rec.fileUrl}
                        alt={rec.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
                      />
                      <div style={{ position: 'absolute', top: 10, right: 10 }}>
                        <Tag color="teal">4D DICOM SCAN</Tag>
                      </div>
                    </div>
                  )
                }
                actions={[
                  <Button
                    key="preview"
                    type="link"
                    icon={<Eye size={16} />}
                    onClick={() => setPreviewRecord(rec)}
                  >
                    Preview Record
                  </Button>,
                  <Button
                    key="download"
                    type="link"
                    icon={<Download size={16} />}
                    onClick={() => window.open(rec.fileUrl, '_blank')}
                  >
                    Download
                  </Button>
                ]}
              >
                <Card.Meta
                  title={
                    <span style={{ fontSize: 15, fontWeight: 600, color: '#1D2939' }}>
                      {rec.title}
                    </span>
                  }
                  description={
                    <div style={{ marginTop: 8 }}>
                      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                        Doctor: <strong>{rec.uploadedBy}</strong>
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                        Date: {rec.uploadedAt}
                      </Text>
                      {rec.notes && (
                        <div
                          style={{
                            marginTop: 8,
                            fontSize: 12,
                            color: '#475467',
                            background: '#F8FAFC',
                            padding: 6,
                            borderRadius: 4,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          Notes: {rec.notes}
                        </div>
                      )}
                    </div>
                  }
                />
              </Card>
            </Col>
          );
        })}
      </Row>

      <ScanPreviewModal
        record={previewRecord}
        open={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
      />
    </div>
  );
};
