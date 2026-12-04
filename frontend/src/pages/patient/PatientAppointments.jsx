import React, { useState } from 'react';
import { Card, Typography, Button, Spin, Alert, Table, Tag, Modal, Form, Select, DatePicker, Input, App as AntdApp } from 'antd';
import dayjs from 'dayjs';
import { patientApi } from '../../api/client';
import { useLoad } from '../../hooks/useLoad';

const { Title } = Typography;

const STATUS_COLOR = { ACCEPTED: 'green', PENDING: 'gold', DECLINED: 'red' };

const loadAll = async () => {
  const [appointments, doctors] = await Promise.all([patientApi.getAppointments(), patientApi.getDoctors()]);
  return { appointments, doctors };
};

export const PatientAppointments = () => {
  const { message } = AntdApp.useApp();
  const { data, loading, error, reload } = useLoad(loadAll);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  if (loading) return <Spin size="large" />;
  if (!data) return <Alert type="error" showIcon message="Could not load appointments" description={error} />;

  const book = async (values) => {
    setSaving(true);
    try {
      await patientApi.bookAppointment({ ...values, appointment_date: values.appointment_date.toISOString() });
      message.success('Request sent to the doctor.');
      setOpen(false);
      reload();
    } catch (err) {
      message.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>Appointments</Title>
        <Button type="primary" onClick={() => setOpen(true)}>Book appointment</Button>
      </div>
      <Card className="metric-card">
        <Table
          dataSource={data.appointments}
          rowKey="id"
          scroll={{ x: true }}
          locale={{ emptyText: 'No appointments yet.' }}
          columns={[
            { title: 'Doctor', dataIndex: 'doctor_name' },
            { title: 'When', dataIndex: 'appointment_date', render: (d) => dayjs(d).format('D MMM YYYY, h:mm A') },
            { title: 'Type', dataIndex: 'appointment_type' },
            { title: 'Reason', dataIndex: 'symptom_description' },
            { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={STATUS_COLOR[s]}>{s}</Tag> },
          ]}
        />
      </Card>

      <Modal open={open} onCancel={() => setOpen(false)} title="Book appointment" footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={book} preserve={false}>
          <Form.Item name="doctor_id" label="Doctor" rules={[{ required: true }]}>
            <Select options={data.doctors.map((d) => ({ value: d.id, label: `${d.full_name} (${d.specialization})` }))} />
          </Form.Item>
          <Form.Item name="appointment_date" label="Date and time" rules={[{ required: true }]}>
            <DatePicker
              showTime={{ format: 'HH:mm', minuteStep: 15 }}
              format="D MMM YYYY, HH:mm"
              style={{ width: '100%' }}
              disabledDate={(d) => d && d < dayjs().startOf('day')}
            />
          </Form.Item>
          <Form.Item name="symptom_description" label="Reason for visit" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving} block>Send request</Button>
        </Form>
      </Modal>
    </div>
  );
};
