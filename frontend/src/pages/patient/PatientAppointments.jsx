import React, { useState } from 'react';
import { Card, Row, Col, Typography, Calendar, DatePicker, Select, Button, Form, Input, Modal, Tag, Table, Space, message, Badge } from 'antd';
import { Calendar as CalendarIcon, Clock, Plus, Filter, UserCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

export const PatientAppointments = () => {
  const { currentUser } = useAuth();
  const { doctors, appointments, bookAppointment } = useData();

  const [selectedSpecialty, setSelectedSpecialty] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(dayjs().add(1, 'day'));
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('10:00 AM');
  const [form] = Form.useForm();

  const myAppointments = appointments.filter((a) => a.patientId === currentUser?.id);

  // Filter doctors by selected specialty
  const filteredDoctors = selectedSpecialty === 'ALL'
    ? doctors
    : doctors.filter((d) => d.specialization.toLowerCase().includes(selectedSpecialty.toLowerCase()));

  const handleBookSubmit = (values) => {
    const selectedDoc = doctors.find((d) => d.id === values.doctorId);
    if (!selectedDoc) return;

    const fullDateTime = dayjs(values.appointmentDate).format('YYYY-MM-DD') + ' ' + selectedTimeSlot;

    bookAppointment({
      patientId: currentUser.id,
      patientName: currentUser.name,
      doctorId: selectedDoc.id,
      doctorName: selectedDoc.name,
      specialty: selectedDoc.specialization,
      date: fullDateTime,
      symptoms: values.symptoms,
      type: values.appointmentType || 'Standard Consultation'
    });

    message.success('Appointment request submitted successfully to ' + selectedDoc.name);
    setIsModalOpen(false);
    form.resetFields();
  };

  const columns = [
    {
      title: 'Doctor Name & Specialty',
      dataIndex: 'doctorName',
      key: 'doctorName',
      render: (text, record) => (
        <div>
          <Text strong style={{ color: '#005A9C', display: 'block' }}>{text}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{record.specialty}</Text>
        </div>
      )
    },
    {
      title: 'Appointment Time',
      dataIndex: 'date',
      key: 'date',
      render: (text) => (
        <Space>
          <Clock size={14} color="#667085" />
          <span>{text}</span>
        </Space>
      )
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type) => <Tag color="blue">{type}</Tag>
    },
    {
      title: 'Symptom Description',
      dataIndex: 'symptoms',
      key: 'symptoms',
      ellipsis: true
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'gold';
        if (status === 'ACCEPTED') color = 'green';
        if (status === 'DECLINED') color = 'red';
        return <Tag color={color}>{status}</Tag>;
      }
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Appointment Scheduling</Title>
          <Text type="secondary">Book, reschedule, and track your clinical sessions with specialist physicians.</Text>
        </div>

        <Button
          type="primary"
          size="large"
          icon={<Plus size={18} />}
          onClick={() => setIsModalOpen(true)}
        >
          Book New Consultation
        </Button>
      </div>

      <Row gutter={[24, 24]}>
        {/* Left Interactive Calendar Preview */}
        <Col xs={24} lg={10}>
          <Card
            className="metric-card"
            title={
              <Space>
                <CalendarIcon size={18} color="#005A9C" />
                <span style={{ fontWeight: 600 }}>Interactive Clinic Calendar</span>
              </Space>
            }
          >
            <Calendar
              fullscreen={false}
              onChange={(value) => setSelectedDate(value)}
              headerRender={({ value, onChange }) => {
                const start = value.clone().startOf('month');
                return (
                  <div style={{ padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong style={{ fontSize: 15 }}>{value.format('MMMM YYYY')}</Text>
                  </div>
                );
              }}
            />
            <div style={{ marginTop: 16, background: '#F8FAFC', padding: 12, borderRadius: 8, border: '1px solid #E4E7EC' }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                Selected Date: {selectedDate.format('dddd, MMMM D, YYYY')}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Available slots are open for Cardiology, Neurology, and Pulmonology.
              </Text>
            </div>
          </Card>
        </Col>

        {/* Right Doctor Filter & Active Appointments List */}
        <Col xs={24} lg={14}>
          <Card
            className="metric-card"
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: 12 }}>
                <span style={{ fontWeight: 600 }}>Available Specialists</span>
                <Space>
                  <Filter size={14} color="#667085" />
                  <Select
                    defaultValue="ALL"
                    style={{ width: 210 }}
                    onChange={(val) => setSelectedSpecialty(val)}
                  >
                    <Option value="ALL">All Specialties</Option>
                    <Option value="Cardiology">Cardiology & Internal</Option>
                    <Option value="Neurology">Neurology & Brain</Option>
                    <Option value="Pulmonology">Pulmonology & Respiratory</Option>
                  </Select>
                </Space>
              </div>
            }
            style={{ marginBottom: 24 }}
          >
            <Row gutter={[16, 16]}>
              {filteredDoctors.map((doc) => (
                <Col xs={24} sm={12} key={doc.id}>
                  <div
                    style={{
                      border: '1px solid #EAECF0',
                      borderRadius: 10,
                      padding: 14,
                      background: '#FFFFFF',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          backgroundColor: '#E6F0FA',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#005A9C',
                          fontWeight: 700
                        }}
                      >
                        {doc.name.replace('Dr. ', '').charAt(0)}
                      </div>
                      <div>
                        <Text strong style={{ fontSize: 14, display: 'block', color: '#1D2939' }}>{doc.name}</Text>
                        <Tag color="blue" style={{ fontSize: 10, margin: 0 }}>{doc.specialization}</Tag>
                      </div>
                    </div>

                    <div style={{ fontSize: 12, color: '#667085', marginBottom: 12 }}>
                      🕒 Hours: {doc.schedule.join(', ')}
                    </div>

                    <Button
                      type="primary"
                      ghost
                      block
                      size="small"
                      onClick={() => {
                        form.setFieldsValue({ doctorId: doc.id });
                        setIsModalOpen(true);
                      }}
                    >
                      Book Session
                    </Button>
                  </div>
                </Col>
              ))}
            </Row>
          </Card>

          {/* History / Appointments Table */}
          <Card
            className="metric-card"
            title={<span style={{ fontWeight: 600 }}>My Appointment History & Status</span>}
          >
            <Table
              dataSource={myAppointments}
              columns={columns}
              rowKey="id"
              pagination={false}
              size="middle"
            />
          </Card>
        </Col>
      </Row>

      {/* Booking Submission Modal */}
      <Modal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        title="Schedule Clinical Appointment"
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleBookSubmit} initialValues={{ appointmentDate: dayjs().add(1, 'day') }}>
          <Form.Item
            name="doctorId"
            label="Select Specialist Physician"
            rules={[{ required: true, message: 'Please select a doctor' }]}
          >
            <Select placeholder="Choose attending doctor">
              {doctors.map((d) => (
                <Option key={d.id} value={d.id}>
                  {d.name} — {d.specialization}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={14}>
              <Form.Item
                name="appointmentDate"
                label="Preferred Date"
                rules={[{ required: true }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>

            <Col span={10}>
              <Form.Item label="Available Time Slot">
                <Select value={selectedTimeSlot} onChange={(v) => setSelectedTimeSlot(v)}>
                  <Option value="09:30 AM">09:30 AM</Option>
                  <Option value="11:00 AM">11:00 AM</Option>
                  <Option value="02:30 PM">02:30 PM</Option>
                  <Option value="04:15 PM">04:15 PM</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="appointmentType"
            label="Consultation Type"
            initialValue="Standard Follow-up"
          >
            <Select>
              <Option value="Routine Follow-up">Routine Follow-up</Option>
              <Option value="Diagnostic Review">Diagnostic Review</Option>
              <Option value="Urgent Consultation">Urgent Consultation</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="symptoms"
            label="Describe Current Symptoms or Reason for Visit"
            rules={[{ required: true, message: 'Please provide a brief description' }]}
          >
            <Input.TextArea rows={3} placeholder="e.g. Mild palpitations after exercise, routine blood test check..." />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
            <Button onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit">Submit Request</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
