import React, { useState } from 'react';
import { Card, Table, Tag, Button, Modal, Form, Input, Select, Transfer, Typography, Space, message, Tabs, Badge } from 'antd';
import { UserPlus, UserCheck, ShieldAlert, CheckCircle, RefreshCw, Mail, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const { Title, Text } = Typography;
const { Option } = Select;

export const UserManagement = () => {
  const { currentUser } = useAuth();
  const { doctors, patients, emergencyAlerts, addDoctor, toggleDoctorStatus, assignPatientsToDoctor, resolveEmergencyAlert } = useData();

  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [selectedDoctorForTransfer, setSelectedDoctorForTransfer] = useState(doctors[0]?.id || 'd-201');
  const [targetKeys, setTargetKeys] = useState(() => {
    return patients.filter((p) => p.assignedDoctorId === (doctors[0]?.id || 'd-201')).map((p) => p.id);
  });

  const [doctorForm] = Form.useForm();

  const doctorColumns = [
    {
      title: 'Doctor ID & Name',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <div>
          <Text strong style={{ color: '#005A9C', fontSize: 14 }}>{name}</Text>
          <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>ID: {record.id}</Text>
        </div>
      )
    },
    {
      title: 'Specialization',
      dataIndex: 'specialization',
      key: 'specialization',
      render: (spec) => <Tag color="blue">{spec}</Tag>
    },
    {
      title: 'Email Address',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: 'Account Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'Active' ? 'green' : 'red'}>{status}</Tag>
      )
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button
          type={record.status === 'Active' ? 'default' : 'primary'}
          danger={record.status === 'Active'}
          size="small"
          onClick={() => {
            toggleDoctorStatus(record.id);
            message.info(`Account status for ${record.name} updated.`);
          }}
        >
          {record.status === 'Active' ? 'Deactivate Account' : 'Reactivate Account'}
        </Button>
      )
    }
  ];

  const transferDataSource = patients.map((p) => ({
    key: p.id,
    title: `${p.name} (${p.id}) - TMD Score: ${p.tmdRiskScore}`,
    description: `Age: ${p.age} • Ward: ${p.location}`,
    chosen: p.assignedDoctorId === selectedDoctorForTransfer
  }));

  const handleDoctorSelectChange = (docId) => {
    setSelectedDoctorForTransfer(docId);
    const assignedIds = patients.filter((p) => p.assignedDoctorId === docId).map((p) => p.id);
    setTargetKeys(assignedIds);
  };

  const handleTransferChange = (newTargetKeys) => {
    setTargetKeys(newTargetKeys);
    assignPatientsToDoctor(selectedDoctorForTransfer, newTargetKeys);
    message.success('Doctor-Patient mapping updated successfully!');
  };

  const handleCreateDoctor = (values) => {
    addDoctor({
      name: values.name,
      specialization: values.specialization,
      email: values.email
    });
    message.success(`Doctor account for ${values.name} provisioned successfully!`);
    setIsDoctorModalOpen(false);
    doctorForm.resetFields();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>User Provisioning & Doctor-Patient Matrix</Title>
          <Text type="secondary">System Manager Administration (Manager: <strong>{currentUser?.name || 'ANKUSH'}</strong>)</Text>
        </div>

        <Button
          type="primary"
          icon={<UserPlus size={16} />}
          onClick={() => setIsDoctorModalOpen(true)}
          size="large"
        >
          Provision New Specialist Account
        </Button>
      </div>

      <Card className="metric-card">
        <Tabs
          defaultActiveKey="1"
          size="large"
          items={[
            {
              key: '1',
              label: (
                <Space>
                  <UserCheck size={16} />
                  <span>Attending Doctors Directory</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '12px 0' }}>
                  <Table
                    dataSource={doctors}
                    columns={doctorColumns}
                    rowKey="id"
                    pagination={false}
                  />
                </div>
              )
            },
            {
              key: '2',
              label: (
                <Space>
                  <RefreshCw size={16} />
                  <span>Doctor-Patient Assignment Matrix</span>
                </Space>
              ),
              children: (
                <div style={{ padding: '16px 0' }}>
                  <div style={{ marginBottom: 20, maxWidth: 480 }}>
                    <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 6 }}>
                      Select Primary TMD Specialist:
                    </Text>
                    <Select
                      style={{ width: '100%' }}
                      size="large"
                      value={selectedDoctorForTransfer}
                      onChange={handleDoctorSelectChange}
                    >
                      {doctors.map((d) => (
                        <Option key={d.id} value={d.id}>
                          {d.name} ({d.specialization})
                        </Option>
                      ))}
                    </Select>
                  </div>

                  <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                    Move patients to the right target box to map/assign them to the selected primary specialist:
                  </Text>

                  <Transfer
                    dataSource={transferDataSource}
                    titles={['Unassigned / Other TMD Patients', 'Assigned to Selected Specialist']}
                    targetKeys={targetKeys}
                    onChange={handleTransferChange}
                    render={(item) => item.title}
                    listStyle={{ width: 380, height: 380 }}
                  />
                </div>
              )
            },
            {
              key: '3',
              label: (
                <Space>
                  <ShieldAlert size={16} color="#D90429" />
                  <span>Real-Time Emergency Monitor Log</span>
                  {emergencyAlerts.filter((a) => a.status === 'ACTIVE').length > 0 && (
                    <Badge count={emergencyAlerts.filter((a) => a.status === 'ACTIVE').length} overflowCount={99} />
                  )}
                </Space>
              ),
              children: (
                <div style={{ padding: '16px 0' }}>
                  <Table
                    dataSource={emergencyAlerts}
                    rowKey="id"
                    columns={[
                      {
                        title: 'Timestamp',
                        dataIndex: 'triggeredAt',
                        key: 'triggeredAt',
                        render: (t) => <Text style={{ fontFamily: 'monospace' }}>{t}</Text>
                      },
                      {
                        title: 'Patient Name & ID',
                        dataIndex: 'patientName',
                        key: 'patientName',
                        render: (name, record) => (
                          <div>
                            <Text strong style={{ color: '#D90429' }}>{name}</Text>
                            <Text type="secondary" style={{ display: 'block', fontSize: 11 }}>{record.patientId}</Text>
                          </div>
                        )
                      },
                      {
                        title: 'Assigned Specialist',
                        dataIndex: 'assignedDoctor',
                        key: 'assignedDoctor'
                      },
                      {
                        title: 'Ward Location',
                        dataIndex: 'location',
                        key: 'location',
                        render: (loc) => <Tag color="volcano">{loc}</Tag>
                      },
                      {
                        title: 'Emergency Details',
                        dataIndex: 'reason',
                        key: 'reason'
                      },
                      {
                        title: 'Resolution Toggle',
                        key: 'status',
                        render: (_, record) => (
                          record.status === 'ACTIVE' ? (
                            <Button
                              type="primary"
                              danger
                              icon={<CheckCircle size={14} />}
                              onClick={() => {
                                resolveEmergencyAlert(record.id);
                                message.success('Emergency flag resolved.');
                              }}
                            >
                              Toggle Resolve
                            </Button>
                          ) : (
                            <Tag color="green">RESOLVED AT {record.resolvedAt || '14:20'}</Tag>
                          )
                        )
                      }
                    ]}
                  />
                </div>
              )
            }
          ]}
        />
      </Card>

      {/* Provision Doctor Modal */}
      <Modal
        open={isDoctorModalOpen}
        onCancel={() => setIsDoctorModalOpen(false)}
        title="Provision New Specialist Doctor Account"
        footer={null}
        destroyOnClose
      >
        <Form form={doctorForm} layout="vertical" onFinish={handleCreateDoctor}>
          <Form.Item
            name="name"
            label="Doctor Full Name"
            rules={[{ required: true, message: 'Please enter doctor name' }]}
          >
            <Input prefix={<User size={16} color="#667085" />} placeholder="Dr. Aditi / Dr. Krrish..." />
          </Form.Item>

          <Form.Item
            name="specialization"
            label="Medical Specialization"
            rules={[{ required: true, message: 'Please enter specialization' }]}
          >
            <Input placeholder="e.g. Neuromuscular & TMD Diagnostics" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Hospital Email Address"
            rules={[{ required: true, message: 'Please enter email' }]}
          >
            <Input prefix={<Mail size={16} color="#667085" />} placeholder="doctor@spandana.med" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
            <Button onClick={() => setIsDoctorModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit">Provision Account</Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
