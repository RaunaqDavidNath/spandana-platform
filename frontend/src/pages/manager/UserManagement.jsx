import React, { useState } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Input, Select, DatePicker,
  Typography, Space, Tabs, Badge, Alert, Spin, Tooltip, App as AntdApp
} from 'antd';
import {
  UserPlus, Stethoscope, ShieldAlert, CheckCircle, CalendarClock,
  Users, AlertTriangle, RefreshCw
} from 'lucide-react';
import dayjs from 'dayjs';
import { useAuth } from '../../context/AuthContext';
import { useManagerData } from '../../hooks/useManagerData';
import { ScreeningTag } from '../../components/Screening';

const { Title, Text } = Typography;
const { Option } = Select;


// antd Selects can't hold a null option value, so "no doctor" gets a sentinel.
const UNASSIGNED = '__unassigned__';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const VISIT_TYPES = [
  'TMD Follow-up',
  'TMD Risk Assessment',
  'Acute TMD Assessment',
  'Routine Neuromuscular Check',
];

const formatVisit = (iso) => dayjs(iso).format('ddd, D MMM · h:mm A');

export const UserManagement = () => {
  // Hook-based message/modal so toasts inherit the ConfigProvider theme.
  const { message, modal } = AntdApp.useApp();
  const { currentUser } = useAuth();
  const {
    patients, doctors, emergencies, loading, error, reload,
    assignDoctor, createPatient, createDoctor, setDoctorStatus,
    scheduleAppointment, rescheduleAppointment, resolveEmergency,
  } = useManagerData();

  const [bookingPatient, setBookingPatient] = useState(null);
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [bookingForm] = Form.useForm();
  const [doctorForm] = Form.useForm();

  const activeDoctors = doctors.filter((d) => d.is_active);
  const unassignedCount = patients.filter((p) => !p.assigned_doctor_id).length;
  const unscheduledCount = patients.filter((p) => !p.next_appointment).length;
  const openAlerts = emergencies.filter((a) => a.status === 'ACTIVE');

  // ─── Assignment ────────────────────────────────────────────────────────────
  const applyAssignment = async (patient, doctorId) => {
    const { ok, error: err } = await assignDoctor(patient.id, doctorId);
    if (!ok) return message.error(err);
    const doctorName = doctors.find((d) => d.id === doctorId)?.full_name;
    message.success(
      doctorId
        ? `${patient.full_name} is now with ${doctorName}.`
        : `${patient.full_name} is no longer assigned to a doctor.`
    );
  };

  const handleAssignChange = (patient, selected) => {
    const doctorId = selected === UNASSIGNED ? null : selected;
    // Moving a patient off a doctor who already has them is worth confirming —
    // it silently changes another doctor's caseload.
    if (patient.assigned_doctor_id && patient.assigned_doctor_id !== doctorId) {
      const toName = doctorId
        ? doctors.find((d) => d.id === doctorId)?.full_name
        : 'nobody (unassigned)';
      modal.confirm({
        title: `Move ${patient.full_name}?`,
        content: `${patient.full_name} is currently with ${patient.assigned_doctor_name}. Move them to ${toName}?`,
        okText: 'Yes, move patient',
        cancelText: 'Cancel',
        onOk: () => applyAssignment(patient, doctorId),
      });
      return;
    }
    applyAssignment(patient, doctorId);
  };

  // ─── Booking ───────────────────────────────────────────────────────────────
  const openBooking = (patient) => setBookingPatient(patient);

  // The modal is destroyed when hidden, so the form has to receive these as
  // initialValues on mount — setFieldsValue before it mounts would be dropped.
  const bookingDefaults = (patient) => {
    if (!patient) return {};
    const existing = patient.next_appointment;
    return {
      doctor_id: existing?.doctor_id || patient.assigned_doctor_id || undefined,
      appointment_date: existing ? dayjs(existing.appointment_date) : undefined,
      appointment_type: existing?.appointment_type || 'TMD Follow-up',
      symptom_description: existing?.symptom_description || '',
    };
  };

  const handleBooking = async (values) => {
    setSaving(true);
    const existing = bookingPatient.next_appointment;
    // Same doctor as the existing visit → move that visit. Different doctor → book a new one.
    const isReschedule = existing && existing.doctor_id === values.doctor_id;

    const { ok, error: err } = isReschedule
      ? await rescheduleAppointment(existing.id, {
          appointment_date: values.appointment_date.toISOString(),
        })
      : await scheduleAppointment({
          patient_id: bookingPatient.id,
          doctor_id: values.doctor_id,
          appointment_date: values.appointment_date.toISOString(),
          appointment_type: values.appointment_type,
          symptom_description: values.symptom_description || null,
        });
    setSaving(false);

    if (!ok) return message.error(err);
    message.success(
      `${bookingPatient.full_name} booked for ${formatVisit(values.appointment_date)}.`
    );
    setBookingPatient(null);
    bookingForm.resetFields();
  };

  // ─── Patients ──────────────────────────────────────────────────────────────
  const handleCreatePatient = async ({ date_of_birth, ...values }) => {
    setSaving(true);
    const { ok, error: err } = await createPatient({
      ...values,
      date_of_birth: date_of_birth ? date_of_birth.format('YYYY-MM-DD') : null,
    });
    setSaving(false);
    if (!ok) return message.error(err);
    message.success(`${values.full_name} can now sign in with ${values.email}.`);
    setIsPatientModalOpen(false);
  };

  // ─── Doctors ───────────────────────────────────────────────────────────────
  const handleCreateDoctor = async (values) => {
    setSaving(true);
    const { ok, error: err } = await createDoctor(values);
    setSaving(false);
    if (!ok) return message.error(err);
    message.success(`${values.full_name} can now sign in with ${values.email}.`);
    setIsDoctorModalOpen(false);
    doctorForm.resetFields();
  };

  const handleToggleDoctor = async (doctor) => {
    const { ok, error: err } = await setDoctorStatus(doctor.id, !doctor.is_active);
    if (!ok) return message.error(err);
    message.success(
      `${doctor.full_name} is now ${doctor.is_active ? 'deactivated' : 'active'}.`
    );
  };

  // ─── Columns ───────────────────────────────────────────────────────────────
  const patientColumns = [
    {
      title: 'Patient',
      key: 'patient',
      render: (_, p) => (
        <div>
          <Text strong style={{ fontSize: 14 }}>{p.full_name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
            {[p.age && `${p.age} yrs`, p.location].filter(Boolean).join(' · ')}
          </Text>
        </div>
      ),
    },
    {
      title: 'Latest screening',
      key: 'screening',
      width: 180,
      sorter: (a, b) => (a.latest_screening?.score || 0) - (b.latest_screening?.score || 0),
      render: (_, p) => <ScreeningTag screening={p.latest_screening} />,
    },
    {
      title: 'Assigned doctor',
      key: 'doctor',
      width: 280,
      render: (_, p) => (
        <Select
          style={{ width: '100%' }}
          value={p.assigned_doctor_id || UNASSIGNED}
          onChange={(selected) => handleAssignChange(p, selected)}
          status={p.assigned_doctor_id ? '' : 'warning'}
        >
          <Option value={UNASSIGNED}>— Not assigned —</Option>
          {activeDoctors.map((d) => (
            <Option key={d.id} value={d.id}>
              {d.full_name} ({plural(d.patient_count, 'patient')})
            </Option>
          ))}
        </Select>
      ),
    },
    {
      title: 'Next visit',
      key: 'next',
      render: (_, p) =>
        p.next_appointment ? (
          <div>
            <Text strong style={{ fontSize: 13 }}>
              {formatVisit(p.next_appointment.appointment_date)}
            </Text>
            <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
              {p.next_appointment.doctor_name} · {p.next_appointment.appointment_type}
            </Text>
          </div>
        ) : (
          <Text style={{ color: '#D97706' }}>Not scheduled</Text>
        ),
    },
    {
      title: '',
      key: 'action',
      width: 140,
      render: (_, p) => (
        <Button
          type={p.next_appointment ? 'default' : 'primary'}
          icon={<CalendarClock size={15} />}
          onClick={() => openBooking(p)}
        >
          {p.next_appointment ? 'Reschedule' : 'Book visit'}
        </Button>
      ),
    },
  ];

  const doctorColumns = [
    {
      title: 'Doctor',
      key: 'name',
      render: (_, d) => (
        <div>
          <Text strong style={{ color: '#005A9C', fontSize: 14 }}>{d.full_name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{d.email}</Text>
        </div>
      ),
    },
    {
      title: 'Specialisation',
      dataIndex: 'specialization',
      key: 'specialization',
      render: (spec) => <Tag color="blue">{spec}</Tag>,
    },
    {
      title: 'Caseload',
      key: 'caseload',
      sorter: (a, b) => a.patient_count - b.patient_count,
      render: (_, d) => (
        <div>
          <Text strong>{plural(d.patient_count, 'patient')}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
            {plural(d.upcoming_appointments, 'upcoming visit')}
          </Text>
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, d) => (
        <Tag color={d.is_active ? 'green' : 'red'}>
          {d.is_active ? 'Active' : 'Deactivated'}
        </Tag>
      ),
    },
    {
      title: '',
      key: 'action',
      render: (_, d) => (
        <Tooltip
          title={
            d.is_active && d.patient_count > 0
              ? 'Reassign this doctor’s patients before deactivating'
              : ''
          }
        >
          <Button
            danger={d.is_active}
            type={d.is_active ? 'default' : 'primary'}
            disabled={d.is_active && d.patient_count > 0}
            onClick={() => handleToggleDoctor(d)}
          >
            {d.is_active ? 'Deactivate' : 'Reactivate'}
          </Button>
        </Tooltip>
      ),
    },
  ];

  const emergencyColumns = [
    {
      title: 'Time',
      dataIndex: 'triggered_at',
      key: 'triggered_at',
      render: (t) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{formatVisit(t)}</Text>,
    },
    {
      title: 'Patient',
      key: 'patient',
      render: (_, a) => (
        <div>
          <Text strong style={{ color: '#D90429' }}>{a.patient_name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
            {a.location || 'Location unknown'}
          </Text>
        </div>
      ),
    },
    {
      title: 'Doctor',
      dataIndex: 'assigned_doctor_name',
      key: 'doctor',
      render: (name) => name || <Text type="secondary">Not assigned</Text>,
    },
    { title: 'Reason', dataIndex: 'reason', key: 'reason' },
    {
      title: '',
      key: 'action',
      render: (_, a) =>
        a.status === 'ACTIVE' ? (
          <Button
            type="primary"
            danger
            icon={<CheckCircle size={14} />}
            onClick={async () => {
              const { ok, error: err } = await resolveEmergency(a.id);
              ok ? message.success('Alert resolved.') : message.error(err);
            }}
          >
            Mark resolved
          </Button>
        ) : (
          <Tag color="green">Resolved</Tag>
        ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#667085' }}>Loading assignment desk...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>Assignment Desk</Title>
          <Text type="secondary">
            Assign patients to doctors and book their next visit — {currentUser?.name || 'Manager'}
          </Text>
        </div>
        <Button icon={<RefreshCw size={15} />} onClick={reload}>Refresh</Button>
      </div>

      {error && (
        <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />
      )}

      {(unassignedCount > 0 || unscheduledCount > 0) && (
        <Alert
          type="warning"
          showIcon
          icon={<AlertTriangle size={18} />}
          style={{ marginBottom: 16 }}
          message="Needs your attention"
          description={
            [
              unassignedCount > 0 && `${unassignedCount} patient${unassignedCount === 1 ? ' has' : 's have'} no doctor`,
              unscheduledCount > 0 && `${unscheduledCount} patient${unscheduledCount === 1 ? ' has' : 's have'} no next visit booked`,
            ].filter(Boolean).join(' · ')
          }
        />
      )}

      <Card className="metric-card">
        <Tabs
          defaultActiveKey="patients"
          size="large"
          items={[
            {
              key: 'patients',
              label: (
                <Space><Users size={16} /><span>Patients ({patients.length})</span></Space>
              ),
              children: (
                <div style={{ padding: '8px 0' }}>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                    One row per patient. Pick a doctor from the dropdown to assign or move them —
                    it saves straight away. Use <strong>Book visit</strong> to set their next appointment time.
                  </Text>
                  <Button type="primary" icon={<UserPlus size={16} />} onClick={() => setIsPatientModalOpen(true)} style={{ marginBottom: 16 }}>
                    Add patient
                  </Button>
                  <Table
                    dataSource={patients}
                    columns={patientColumns}
                    rowKey="id"
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'doctors',
              label: (
                <Space><Stethoscope size={16} /><span>Doctors ({doctors.length})</span></Space>
              ),
              children: (
                <div style={{ padding: '8px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 16, flexWrap: 'wrap' }}>
                    <Text type="secondary">
                      Who is on staff, what they specialise in, and how many patients they carry.
                    </Text>
                    <Button type="primary" icon={<UserPlus size={16} />} onClick={() => setIsDoctorModalOpen(true)}>
                      Add doctor
                    </Button>
                  </div>
                  <Table
                    dataSource={doctors}
                    columns={doctorColumns}
                    rowKey="id"
                    pagination={false}
                  />
                </div>
              ),
            },
            {
              key: 'emergencies',
              label: (
                <Space>
                  <ShieldAlert size={16} color="#D90429" />
                  <span>Emergencies</span>
                  {openAlerts.length > 0 && <Badge count={openAlerts.length} />}
                </Space>
              ),
              children: (
                <div style={{ padding: '8px 0' }}>
                  <Table
                    dataSource={emergencies}
                    columns={emergencyColumns}
                    rowKey="id"
                    pagination={false}
                    locale={{ emptyText: 'No emergency alerts.' }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Book / reschedule a visit */}
      <Modal
        open={!!bookingPatient}
        onCancel={() => setBookingPatient(null)}
        title={bookingPatient ? `Next visit for ${bookingPatient.full_name}` : ''}
        footer={null}
        destroyOnHidden
      >
        <Form
          key={bookingPatient?.id}
          form={bookingForm}
          layout="vertical"
          onFinish={handleBooking}
          initialValues={bookingDefaults(bookingPatient)}
          preserve={false}
        >
          <Form.Item
            name="doctor_id"
            label="Doctor"
            rules={[{ required: true, message: 'Pick the doctor for this visit' }]}
          >
            <Select placeholder="Choose a doctor" size="large">
              {activeDoctors.map((d) => (
                <Option key={d.id} value={d.id}>
                  {d.full_name} — {d.specialization}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="appointment_date"
            label="Date & time"
            rules={[{ required: true, message: 'Pick a date and time' }]}
          >
            <DatePicker
              showTime={{ format: 'HH:mm', minuteStep: 15 }}
              format="ddd, D MMM YYYY · HH:mm"
              style={{ width: '100%' }}
              size="large"
              disabledDate={(d) => d && d < dayjs().startOf('day')}
            />
          </Form.Item>

          <Form.Item name="appointment_type" label="Visit type">
            <Select size="large">
              {VISIT_TYPES.map((t) => <Option key={t} value={t}>{t}</Option>)}
            </Select>
          </Form.Item>

          <Form.Item name="symptom_description" label="Note for the doctor (optional)">
            <Input.TextArea rows={2} placeholder="Anything the doctor should know before the visit" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => setBookingPatient(null)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving}>Confirm booking</Button>
          </div>
        </Form>
      </Modal>

      <Modal
        open={isPatientModalOpen}
        onCancel={() => setIsPatientModalOpen(false)}
        title="Add a patient"
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" onFinish={handleCreatePatient} preserve={false}>
          <Form.Item name="full_name" label="Full name" rules={[{ required: true, message: 'Enter the name' }]}>
            <Input size="large" />
          </Form.Item>
          <Form.Item name="email" label="Email (this is their login)" rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}>
            <Input size="large" />
          </Form.Item>
          <Form.Item name="password" label="Starting password" rules={[{ required: true, min: 6, message: 'At least 6 characters' }]}>
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Form.Item name="date_of_birth" label="Date of birth">
            <DatePicker style={{ width: '100%' }} size="large" />
          </Form.Item>
          <Form.Item name="doctor_id" label="Doctor">
            <Select size="large" allowClear options={activeDoctors.map((d) => ({ value: d.id, label: d.full_name }))} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving} block>Create account</Button>
        </Form>
      </Modal>

      {/* Add a doctor */}
      <Modal
        open={isDoctorModalOpen}
        onCancel={() => setIsDoctorModalOpen(false)}
        title="Add a doctor"
        footer={null}
        destroyOnHidden
      >
        <Form
          form={doctorForm}
          layout="vertical"
          onFinish={handleCreateDoctor}
          initialValues={{ password: 'sampledoctor' }}
          preserve={false}
        >
          <Form.Item name="full_name" label="Full name" rules={[{ required: true, message: 'Enter the doctor’s name' }]}>
            <Input placeholder="Dr. Meera" size="large" />
          </Form.Item>
          <Form.Item name="specialization" label="Specialisation" rules={[{ required: true, message: 'Enter a specialisation' }]}>
            <Input placeholder="Craniofacial Orthopedics & TMD" size="large" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email (this is their login)"
            rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
          >
            <Input placeholder="meera@sample.com" size="large" />
          </Form.Item>
          <Form.Item name="password" label="Starting password" rules={[{ required: true, min: 6, message: 'At least 6 characters' }]}>
            <Input size="large" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => setIsDoctorModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving}>Create account</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
