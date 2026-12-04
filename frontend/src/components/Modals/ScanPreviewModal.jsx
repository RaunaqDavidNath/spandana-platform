import React from 'react';
import dayjs from 'dayjs';
import { Modal, Tag, Typography, Button, Space } from 'antd';
import { FileText, Download, Eye, Calendar, UserCheck } from 'lucide-react';

const { Title, Text, Paragraph } = Typography;

export const ScanPreviewModal = ({ record, open, onClose }) => {
  if (!record) return null;

  // Records arrive snake_case from the API and camelCase from older screens;
  // accept either, and never assume a file was actually attached.
  const fileType = record.file_type ?? record.fileType ?? null;
  const rawUrl = record.file_url ?? record.fileUrl ?? null;
  const fileUrl = rawUrl?.startsWith('/uploads') ? `http://localhost:8000${rawUrl}` : rawUrl;
  const uploadedBy = record.uploadedBy ?? record.doctor_name ?? '—';
  const uploadedAt = record.uploadedAt ?? (record.created_at ? dayjs(record.created_at).format('D MMM YYYY') : '—');
  const notes = record.notes ?? record.doctor_notes ?? null;

  const isPdf =
    fileType === 'PDF' ||
    record.title?.toLowerCase().includes('pdf') ||
    Boolean(fileUrl?.endsWith('.pdf'));

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="close" onClick={onClose}>
          Close Preview
        </Button>,
        <Button
          key="download"
          type="primary"
          icon={<Download size={16} />}
          disabled={!fileUrl}
          onClick={() => fileUrl && window.open(fileUrl, '_blank')}
        >
          Download File
        </Button>
      ]}
      width={800}
      title={
        <Space style={{ paddingRight: 32 }}>
          <span style={{ fontWeight: 600 }}>{record.title}</span>
          {fileType && <Tag color={isPdf ? 'blue' : 'teal'}>{fileType}</Tag>}
        </Space>
      }
      destroyOnHidden
    >
      <div style={{ padding: '12px 0' }}>
        <div
          style={{
            display: 'flex',
            gap: 24,
            marginBottom: 16,
            background: '#F8FAFC',
            padding: 12,
            borderRadius: 8,
            border: '1px solid #E4E7EC'
          }}
        >
          <div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
              <UserCheck size={12} style={{ marginRight: 4 }} /> Provider / Doctor
            </Text>
            <Text strong>{uploadedBy}</Text>
          </div>
          <div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
              <Calendar size={12} style={{ marginRight: 4 }} /> Upload Date
            </Text>
            <Text strong>{uploadedAt}</Text>
          </div>
        </div>

        {notes && (
          <div style={{ marginBottom: 16 }}>
            <Text strong style={{ display: 'block', marginBottom: 4 }}>
              Clinical Findings & Notes:
            </Text>
            <Paragraph
              style={{
                background: '#F0F7FF',
                padding: 12,
                borderRadius: 6,
                borderLeft: '4px solid #005A9C',
                margin: 0
              }}
            >
              {notes}
            </Paragraph>
          </div>
        )}

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          {!fileUrl ? (
            <Text type="secondary">No file attached.</Text>
          ) : isPdf ? (
            <div
              style={{
                height: 400,
                border: '1px dashed #CBD5E1',
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#FAFAFA'
              }}
            >
              <FileText size={64} color="#005A9C" style={{ marginBottom: 12 }} />
              <Title level={4} style={{ margin: '0 0 8px 0' }}>
                PDF Document Viewer
              </Title>
              <Text type="secondary" style={{ marginBottom: 16 }}>
                {record.title} (PDF Diagnostic Report)
              </Text>
              <Button
                type="primary"
                icon={<Eye size={16} />}
                onClick={() => fileUrl && window.open(fileUrl, '_blank')}
              >
                Open Full Document in New Tab
              </Button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', background: '#090D16', borderRadius: 8, padding: 12 }}>
              <img
                src={fileUrl}
                alt={record.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: 450,
                  objectFit: 'contain',
                  borderRadius: 6,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
                }}
              />
              <div style={{ color: '#94A3B8', fontSize: 12, marginTop: 8 }}>
                Attached file
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
