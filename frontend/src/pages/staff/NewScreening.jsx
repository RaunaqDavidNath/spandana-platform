import React, { useState, useEffect, useCallback } from 'react';
import { Card, Form, Select, InputNumber, Upload, Button, Typography, Alert, App as AntdApp } from 'antd';
import { UploadCloud } from 'lucide-react';
import dayjs from 'dayjs';
import { screeningApi } from '../../api/client';
import { ScreeningResults } from '../../components/Screening';

const { Title, Text } = Typography;

export const NewScreening = () => {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm();
  const patientId = Form.useWatch('patientId', form);
  const [patients, setPatients] = useState([]);
  const [screenings, setScreenings] = useState(null);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    screeningApi.getPatients().then(setPatients).catch((err) => setError(err.message));
  }, []);

  const loadResults = useCallback((id) => {
    screeningApi.getForPatient(id).then(setScreenings).catch((err) => setError(err.message));
  }, []);

  // Clear everything tied to the previous person so nothing carries over.
  const handlePatient = (id) => {
    const dob = patients.find((p) => p.id === id)?.date_of_birth;
    form.setFieldsValue({ age: dob ? dayjs().diff(dayjs(dob), 'year') : null, sex: undefined, bruxism: undefined });
    setFile(null);
    setScreenings(null);
    setError(null);
    loadResults(id);
  };

  const handleSubmit = async (values) => {
    if (!file) return message.error('Choose the CSV recording first.');
    setSaving(true);
    setError(null);
    try {
      await screeningApi.upload({ ...values, file });
      message.success('Result saved. The patient can see it when they sign in.');
      setFile(null);
      loadResults(values.patientId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 800 }}>
      <Title level={2} style={{ marginTop: 0 }}>New Screening</Title>
      <Text type="secondary">Pick the person who was recorded, then upload their CSV file.</Text>

      <Card className="metric-card" style={{ margin: '16px 0' }}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="patientId" label="Patient" rules={[{ required: true, message: 'Pick a patient' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Search by name or email"
              onChange={handlePatient}
              disabled={saving}
              options={patients.map((p) => ({ value: p.id, label: `${p.full_name} (${p.email})` }))}
            />
          </Form.Item>
          <Form.Item name="age" label="Age" rules={[{ required: true, message: 'Enter age' }]}>
            <InputNumber min={1} max={119} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="sex" label="Sex" rules={[{ required: true, message: 'Pick one' }]}>
            <Select options={[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }]} />
          </Form.Item>
          <Form.Item name="bruxism" label="Bruxism (teeth grinding)" rules={[{ required: true, message: 'Pick one' }]}>
            <Select options={[{ value: 0, label: 'No' }, { value: 1, label: 'Yes' }]} />
          </Form.Item>
          <Form.Item label="Recording (.csv)" required>
            <Upload.Dragger
              accept=".csv"
              maxCount={1}
              beforeUpload={(chosen) => {
                setFile(chosen);
                return false;
              }}
              onRemove={() => setFile(null)}
              fileList={file ? [{ uid: '1', name: file.name }] : []}
            >
              <UploadCloud size={32} color="#005A9C" />
              <p>Click or drag the CSV from the emg_imu_data folder</p>
            </Upload.Dragger>
          </Form.Item>
          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
          <Button type="primary" htmlType="submit" size="large" block loading={saving}>
            Run model and save result
          </Button>
        </Form>
      </Card>

      {patientId && screenings && <ScreeningResults screenings={screenings} />}
    </div>
  );
};
