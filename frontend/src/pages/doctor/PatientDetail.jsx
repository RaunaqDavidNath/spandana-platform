import React, { useState } from 'react';
import { Card, Tabs, Timeline, Typography, Tag, Button, Upload, Form, Input, Select, Row, Col, Space, message, Divider } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, FileText, UploadCloud, Eye, Download, Activity, AlertTriangle, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { ScanPreviewModal } from '../../components/Modals/ScanPreviewModal';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export const PatientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { patients, medicalRecords, timelines, uploadMedicalRecord, emergencyAlerts } = useData();

  const [previewRecord, setPreviewRecord] = useState(null);
  const [uploadForm] = Form.useForm();
  const [fileList, setFileList] = useState([]);

  const patient = patients.find((p) => p.id === id) || patients[0];
  const patientFiles = medicalRecords.filter((r) => r.patientId === patient.id);
  const patientTimeline = timelines[patient.id] || [];
  const activeAlerts = emergencyAlerts.filter((a) => a.patientId === patient.id && a.status === 'ACTIVE');

  const handleUploadSubmit = (values) => {
    uploadMedicalRecord({
      patientId: patient.id,
      title: values.title,
      fileType: values.fileType || 'DICOM/JPEG',
      uploadedBy: currentUser?.name || 'Dr. Raunaq',
      notes: `sEMG Masseter RMS: ${values.semgRms || 140} µV, Max Opening: ${values.maxOpening || 35} mm. ${values.doctorNotes}`,
      fileUrl: values.fileUrl || 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000'
    });

    message.success('Multimodal TMD session sensor data & report uploaded successfully.');
    uploadForm.resetFields();
    setFileList([]);
  };

  return (
    <div>
      {/* Top Back Nav & Patient Summary */}
      <div style={{ marginBottom: 20 }}>
        <Button
          type="text"
          icon={<ArrowLeft size={16} />}
          onClick={() => navigate('/doctor/patients')}
          style={{ marginBottom: 12 }}
        >
          Back to Patients Directory
        </Button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Title level={2} style={{ margin: 0, color: '#005A9C' }}>{patient.name}</Title>
              <Tag color={patient.tmdRiskLevel === 'HIGH' ? 'red' : patient.tmdRiskLevel === 'MODERATE' ? 'orange' : 'green'}>
                TMD Risk Score: {patient.tmdRiskScore}/100 ({patient.tmdRiskLevel})
              </Tag>
            </div>
            <Text type="secondary" style={{ fontSize: 13 }}>
              Patient ID: <strong>{patient.id}</strong> • Age: {patient.age} yrs • Blood Group: <Tag color="red">{patient.bloodGroup}</Tag> • Ward: {patient.location}
            </Text>
          </div>
        </div>
      </div>

      {/* TMD Multimodal Quick Metrics Card */}
      <Card className="metric-card" style={{ marginBottom: 24, background: '#F8FAFC' }}>
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={6}>
            <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase' }}>MAX OPENING (ROM)</Text>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#1D2939' }}>{patient.maxOpeningMm} mm</div>
          </Col>
          <Col xs={12} sm={6}>
            <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase' }}>sEMG ASYMMETRY</Text>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#00A896' }}>{patient.asymmetryIndexPercent}%</div>
          </Col>
          <Col xs={12} sm={6}>
            <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase' }}>MASSETER RMS (R / L)</Text>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#005A9C' }}>{patient.rightMasseterUv} / {patient.leftMasseterUv} µV</div>
          </Col>
          <Col xs={12} sm={6}>
            <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase' }}>PRIMARY COMPLAINTS</Text>
            <Space wrap size={[2, 4]}>
              {patient.primaryComplaints?.map((c, i) => (
                <Tag color="blue" key={i} style={{ fontSize: 11 }}>{c}</Tag>
              ))}
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Emergency Active Alert Warning */}
      {activeAlerts.length > 0 && (
        <Card style={{ marginBottom: 24, border: '2px solid #D90429', background: '#FFF5F5' }}>
          <Space size="middle">
            <AlertTriangle size={24} color="#D90429" />
            <div>
              <Text strong style={{ color: '#D90429', fontSize: 15 }}>ACTIVE URGENT SOS ALERT FOR THIS PATIENT</Text>
              <Paragraph style={{ margin: 0, fontSize: 13 }}>
                Reason: {activeAlerts[0].reason} • Triggered: {activeAlerts[0].triggeredAt}
              </Paragraph>
            </div>
          </Space>
        </Card>
      )}

      {/* 3 Tabs */}
      <Card className="metric-card">
        <Tabs
          defaultActiveKey="1"
          size="large"
          items={[
            {
              key: '1',
              label: (
                <Space>
                  <Clock size={16} />
                  <span>Tab 1: Medical & TMD Timeline</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '16px 8px' }}>
                  <Title level={4} style={{ marginBottom: 20 }}>
                    Chronological Multimodal Diagnostic Sessions
                  </Title>
                  <Timeline
                    mode="left"
                    items={patientTimeline.map((item) => ({
                      color: item.category.includes('sEMG') ? 'blue' : 'green',
                      children: (
                        <div style={{ paddingBottom: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Text strong style={{ fontSize: 15, color: '#1D2939' }}>{item.title}</Text>
                            <Tag color="purple">{item.date}</Tag>
                          </div>
                          <Text type="secondary" style={{ fontSize: 12, display: 'block', margin: '4px 0' }}>
                            Physician: {item.doctor} • Category: <Tag color="geekblue">{item.category}</Tag>
                          </Text>
                          <Paragraph style={{ background: '#F8FAFC', padding: 10, borderRadius: 6, margin: '8px 0 0 0', borderLeft: '3px solid #00A896' }}>
                            {item.details}
                          </Paragraph>
                        </div>
                      )
                    }))}
                  />
                </div>
              )
            },
            {
              key: '2',
              label: (
                <Space>
                  <Activity size={16} />
                  <span>Tab 2: Multimodal Session Scans ({patientFiles.length})</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '16px 8px' }}>
                  <Row gutter={[20, 20]}>
                    {patientFiles.map((rec) => (
                      <Col xs={24} sm={12} key={rec.id}>
                        <Card
                          className="metric-card"
                          actions={[
                            <Button key="view" type="link" icon={<Eye size={16} />} onClick={() => setPreviewRecord(rec)}>
                              Full Preview
                            </Button>,
                            <Button key="dl" type="link" icon={<Download size={16} />} onClick={() => window.open(rec.fileUrl, '_blank')}>
                              Download File
                            </Button>
                          ]}
                        >
                          <Card.Meta
                            avatar={<Activity size={32} color="#005A9C" />}
                            title={<span style={{ fontSize: 15, fontWeight: 600 }}>{rec.title}</span>}
                            description={
                              <div>
                                <Tag color={rec.fileType === 'PDF' ? 'blue' : 'teal'}>{rec.fileType}</Tag>
                                <div style={{ fontSize: 12, color: '#667085', marginTop: 6 }}>
                                  Uploaded by {rec.uploadedBy} on {rec.uploadedAt}
                                </div>
                                {rec.notes && <Paragraph style={{ fontSize: 12, marginTop: 6, background: '#F8FAFC', padding: 6, borderRadius: 4 }}>Notes: {rec.notes}</Paragraph>}
                              </div>
                            }
                          />
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </div>
              )
            },
            {
              key: '3',
              label: (
                <Space>
                  <UploadCloud size={16} />
                  <span>Tab 3: Upload Session Data</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '16px 8px', maxWidth: 750 }}>
                  <Title level={4} style={{ marginBottom: 16 }}>
                    Upload Multimodal Sensor Payload (sEMG, Kinematics & Acoustics)
                  </Title>
                  <Form form={uploadForm} layout="vertical" onFinish={handleUploadSubmit}>
                    <Form.Item
                      name="title"
                      label="Session Title / Identification"
                      rules={[{ required: true, message: 'Please enter a title' }]}
                    >
                      <Input placeholder="e.g. Session SESS-1043 sEMG Waveform & Kinematics Report" size="large" />
                    </Form.Item>

                    <Row gutter={16}>
                      <Col span={8}>
                        <Form.Item name="fileType" label="Payload Type" initialValue="DICOM/JPEG">
                          <Select size="large">
                            <Option value="DICOM/JPEG">sEMG / Kinematic Image Plot</Option>
                            <Option value="PDF">Acoustic & Vibration PDF Report</Option>
                            <Option value="Raw Payload">JSON Sensor Payload</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="semgRms" label="Masseter RMS (µV)" initialValue={142.5}>
                          <Input size="large" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="maxOpening" label="Max Opening (mm)" initialValue={34.5}>
                          <Input size="large" />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item label="Upload Session Sensor Data Dropzone">
                      <Upload.Dragger
                        name="files"
                        multiple={false}
                        beforeUpload={() => false}
                        onChange={(info) => setFileList(info.fileList)}
                        style={{ padding: '24px 0', background: '#F8FAFC', borderRadius: 8 }}
                      >
                        <p className="ant-upload-drag-icon">
                          <UploadCloud size={40} color="#005A9C" />
                        </p>
                        <p className="ant-upload-text" style={{ fontSize: 14, fontWeight: 600 }}>
                          Click or drag sEMG, Kinematic CSV/DICOM, or Acoustic PDF files here
                        </p>
                        <p className="ant-upload-hint" style={{ fontSize: 12, color: '#667085' }}>
                          Accepts raw sEMG signals (µV), jaw deviation recordings, and acoustic joint click events.
                        </p>
                      </Upload.Dragger>
                    </Form.Item>

                    <Form.Item
                      name="doctorNotes"
                      label="Doctor Clinical Findings & TMD Assessment Notes"
                      rules={[{ required: true, message: 'Please attach clinical notes' }]}
                    >
                      <Input.TextArea
                        rows={4}
                        placeholder="Enter clinical observations regarding masseter fatigue, crepitus, and TMD risk score confirmation..."
                      />
                    </Form.Item>

                    <Button type="primary" htmlType="submit" size="large" icon={<UploadCloud size={18} />} block>
                      Upload Session Payload & Update Timeline
                    </Button>
                  </Form>
                </div>
              )
            }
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
