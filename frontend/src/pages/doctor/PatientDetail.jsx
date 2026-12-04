import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Tabs, Timeline, Typography, Tag, Button, Upload, Form, Input,
  Row, Col, Space, Spin, Alert, App as AntdApp
} from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, UploadCloud, Eye, Download, Activity, AlertTriangle } from 'lucide-react';
import dayjs from 'dayjs';
import { useAuth } from '../../context/AuthContext';
import { doctorApi, screeningApi } from '../../api/client';
import { ScreeningResults, ScreeningTag } from '../../components/Screening';
import { ScanPreviewModal } from '../../components/Modals/ScanPreviewModal';

const { Title, Text, Paragraph } = Typography;


const ageFrom = (dob) => (dob ? dayjs().diff(dayjs(dob), 'year') : null);
const formatDay = (iso) => dayjs(iso).format('D MMM YYYY');

export const PatientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { currentUser } = useAuth();

  const [patient, setPatient] = useState(null);
  const [records, setRecords] = useState([]);
  const [screenings, setScreenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [previewRecord, setPreviewRecord] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [uploadForm] = Form.useForm();

  const load = useCallback(async () => {
    try {
      const data = await doctorApi.getPatientRecords(id);
      setPatient(data.patient);
      setRecords(data.records);
      setScreenings(await screeningApi.getForPatient(id));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadSubmit = async (values) => {
    setUploading(true);
    try {
      await doctorApi.uploadRecord({
        patientId: id,
        title: values.title,
        doctorNotes: values.doctorNotes,
        sessionPayload: {
          semg_data: values.semgRms ? { right_masseter_rms_uv: Number(values.semgRms) } : null,
          kinematics_data: values.maxOpening ? { max_opening_mm: Number(values.maxOpening) } : null,
        },
        file: fileList[0]?.originFileObj || null,
      });
      message.success('Session saved to this patient’s record.');
      uploadForm.resetFields();
      setFileList([]);
      load();
    } catch (err) {
      message.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#667085' }}>Loading patient...</div>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div>
        <Button type="text" icon={<ArrowLeft size={16} />} onClick={() => navigate('/doctor/patients')} style={{ marginBottom: 12 }}>
          Back to my patients
        </Button>
        <Alert type="error" showIcon message="Could not open this patient" description={error} />
      </div>
    );
  }

  const age = ageFrom(patient.date_of_birth);

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Button type="text" icon={<ArrowLeft size={16} />} onClick={() => navigate('/doctor/patients')} style={{ marginBottom: 12 }}>
          Back to my patients
        </Button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Title level={2} style={{ margin: 0, color: '#005A9C' }}>{patient.full_name}</Title>
          <ScreeningTag screening={patient.latest_screening} />
        </div>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {[age && `${age} yrs`, patient.blood_group, patient.location].filter(Boolean).join(' · ')}
        </Text>
      </div>

      <div style={{ marginBottom: 24 }}>
        <ScreeningResults screenings={screenings} />
      </div>

      {patient.medical_history_summary && (
        <Card className="metric-card" style={{ marginBottom: 24 }} title="Background">
          <Paragraph style={{ margin: 0 }}>{patient.medical_history_summary}</Paragraph>
        </Card>
      )}

      <Card className="metric-card">
        <Tabs
          defaultActiveKey="1"
          size="large"
          items={[
            {
              key: '1',
              label: <Space><Clock size={16} /><span>History</span></Space>,
              children: (
                <div style={{ padding: '16px 8px' }}>
                  {records.length === 0 ? (
                    <Text type="secondary">No sessions recorded yet.</Text>
                  ) : (
                    <Timeline
                      mode="left"
                      items={records.map((r) => ({
                        color: r.semg_data ? 'blue' : 'green',
                        children: (
                          <div style={{ paddingBottom: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <Text strong style={{ fontSize: 15 }}>{r.title}</Text>
                              <Tag color="purple">{formatDay(r.created_at)}</Tag>
                            </div>
                            {r.session_id && (
                              <Text type="secondary" style={{ fontSize: 12, display: 'block', margin: '4px 0' }}>
                                Session {r.session_id}
                              </Text>
                            )}
                            {r.doctor_notes && (
                              <Paragraph style={{ background: '#F8FAFC', padding: 10, borderRadius: 6, margin: '8px 0 0 0', borderLeft: '3px solid #00A896' }}>
                                {r.doctor_notes}
                              </Paragraph>
                            )}
                          </div>
                        ),
                      }))}
                    />
                  )}
                </div>
              ),
            },
            {
              key: '2',
              label: <Space><Activity size={16} /><span>Scans & reports ({records.length})</span></Space>,
              children: (
                <div style={{ padding: '16px 8px' }}>
                  {records.length === 0 ? (
                    <Text type="secondary">Nothing uploaded yet.</Text>
                  ) : (
                    <Row gutter={[20, 20]}>
                      {records.map((rec) => (
                        <Col xs={24} sm={12} key={rec.id}>
                          <Card
                            className="metric-card"
                            actions={[
                              <Button key="view" type="link" icon={<Eye size={16} />} onClick={() => setPreviewRecord(rec)}>
                                Preview
                              </Button>,
                              <Button
                                key="dl"
                                type="link"
                                icon={<Download size={16} />}
                                disabled={!rec.file_url}
                                onClick={() => window.open(`http://localhost:8000${rec.file_url}`, '_blank')}
                              >
                                Download
                              </Button>,
                            ]}
                          >
                            <Card.Meta
                              avatar={<Activity size={32} color="#005A9C" />}
                              title={<span style={{ fontSize: 15, fontWeight: 600 }}>{rec.title}</span>}
                              description={
                                <div>
                                  {rec.file_type && <Tag color="blue">{rec.file_type}</Tag>}
                                  <div style={{ fontSize: 12, color: '#667085', marginTop: 6 }}>
                                    {formatDay(rec.created_at)}
                                  </div>
                                  {rec.doctor_notes && (
                                    <Paragraph style={{ fontSize: 12, marginTop: 6, background: '#F8FAFC', padding: 6, borderRadius: 4 }}>
                                      {rec.doctor_notes}
                                    </Paragraph>
                                  )}
                                </div>
                              }
                            />
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  )}
                </div>
              ),
            },
            {
              key: '3',
              label: <Space><UploadCloud size={16} /><span>Add a session</span></Space>,
              children: (
                <div style={{ padding: '16px 8px', maxWidth: 750 }}>
                  <Form form={uploadForm} layout="vertical" onFinish={handleUploadSubmit}>
                    <Form.Item name="title" label="What was this session?" rules={[{ required: true, message: 'Give this session a title' }]}>
                      <Input placeholder="e.g. Follow-up sEMG and jaw movement scan" size="large" />
                    </Form.Item>

                    <Row gutter={16}>
                      <Col xs={24} sm={12}>
                        <Form.Item name="semgRms" label="Muscle activity (µV)">
                          <Input size="large" placeholder="Measured value" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} sm={12}>
                        <Form.Item name="maxOpening" label="Jaw opening (mm)">
                          <Input size="large" placeholder="Measured value" />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item label="Attach a file (optional)">
                      <Upload.Dragger
                        name="files"
                        multiple={false}
                        maxCount={1}
                        beforeUpload={() => false}
                        fileList={fileList}
                        onChange={(info) => setFileList(info.fileList.slice(-1))}
                        style={{ padding: '24px 0', background: '#F8FAFC', borderRadius: 8 }}
                      >
                        <p className="ant-upload-drag-icon"><UploadCloud size={40} color="#005A9C" /></p>
                        <p className="ant-upload-text" style={{ fontSize: 14, fontWeight: 600 }}>
                          Click or drag a scan or report here
                        </p>
                        <p className="ant-upload-hint" style={{ fontSize: 12, color: '#667085' }}>
                          PDF, image, or sensor data file.
                        </p>
                      </Upload.Dragger>
                    </Form.Item>

                    <Form.Item name="doctorNotes" label="Your notes" rules={[{ required: true, message: 'Add your notes' }]}>
                      <Input.TextArea rows={4} placeholder="What you found and what happens next" />
                    </Form.Item>

                    <Button type="primary" htmlType="submit" size="large" icon={<UploadCloud size={18} />} loading={uploading} block>
                      Save to patient record
                    </Button>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <ScanPreviewModal
        record={previewRecord}
        open={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
      />
    </div>
  );
};
