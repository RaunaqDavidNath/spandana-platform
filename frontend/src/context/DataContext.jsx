import React, { createContext, useContext, useState, useEffect } from 'react';
import dayjs from 'dayjs';

const DataContext = createContext();

export const DataProvider = ({ children }) => {
  // 1. Doctors List matching demo_users.md (Dr. Aditi, Dr. Krrish)
  const [doctors, setDoctors] = useState([
    {
      id: 'd-201',
      name: 'Dr. Aditi',
      specialization: 'Radiology & sEMG Diagnostics',
      email: 'aditi@sample.com',
      status: 'Active',
      assignedPatientsCount: 2,
      schedule: ['09:00 - 12:00', '14:00 - 17:00']
    },
    {
      id: 'd-202',
      name: 'Dr. Krrish',
      specialization: 'Craniofacial Orthopedics & TMD Specialist',
      email: 'krish@sample.com',
      status: 'Active',
      assignedPatientsCount: 1,
      schedule: ['10:00 - 13:00', '15:00 - 18:00']
    }
  ]);

  // 2. Patients List matching demo_users.md (Raunaq, Simran, Rahul)
  const [patients, setPatients] = useState([
    {
      key: 'p-101',
      id: 'p-101',
      name: 'Raunaq',
      age: 88,
      gender: 'Male',
      bloodGroup: 'B+',
      lastVisit: '2026-08-01',
      status: 'Moderate TMD Risk',
      tmdRiskScore: 68,
      tmdRiskLevel: 'MODERATE',
      maxOpeningMm: 34.5,
      asymmetryIndexPercent: 38.1,
      rightMasseterUv: 142.5,
      leftMasseterUv: 88.2,
      assignedDoctorId: 'd-201',
      assignedDoctorName: 'Dr. Aditi',
      location: 'Neuromuscular Lab 4B',
      primaryComplaints: ['Bilateral Masseter Stiffness', 'Right TMJ Clicking', 'Morning Bruxism']
    },
    {
      key: 'p-102',
      id: 'p-102',
      name: 'Simran',
      age: 65,
      gender: 'Female',
      bloodGroup: 'A+',
      lastVisit: '2026-08-03',
      status: 'High TMD Risk',
      tmdRiskScore: 84,
      tmdRiskLevel: 'HIGH',
      maxOpeningMm: 28.0,
      asymmetryIndexPercent: 54.7,
      rightMasseterUv: 178.3,
      leftMasseterUv: 102.1,
      assignedDoctorId: 'd-202',
      assignedDoctorName: 'Dr. Krrish',
      location: 'Specialized Suite 2',
      primaryComplaints: ['Severe Right TMJ Pain', 'Acute Jaw Lock Episodes', 'Crepitus on Opening']
    },
    {
      key: 'p-103',
      id: 'p-103',
      name: 'Rahul',
      age: 45,
      gender: 'Male',
      bloodGroup: 'O+',
      lastVisit: '2026-07-25',
      status: 'Low TMD Risk',
      tmdRiskScore: 32,
      tmdRiskLevel: 'LOW',
      maxOpeningMm: 44.2,
      asymmetryIndexPercent: 14.3,
      rightMasseterUv: 96.4,
      leftMasseterUv: 91.2,
      assignedDoctorId: 'd-201',
      assignedDoctorName: 'Dr. Aditi',
      location: 'Outpatient Care',
      primaryComplaints: ['Occasional Left TMJ Click', 'Mild Morning Stiffness']
    }
  ]);

  // 3. Appointments Data
  const [appointments, setAppointments] = useState([
    {
      id: 'apt-501',
      patientId: 'p-101',
      patientName: 'Raunaq',
      doctorId: 'd-201',
      doctorName: 'Dr. Aditi',
      specialty: 'Radiology & sEMG Diagnostics',
      date: dayjs().add(3, 'day').format('YYYY-MM-DD HH:mm'),
      status: 'ACCEPTED',
      symptoms: 'Increased clicking and morning jaw stiffness over past week.',
      type: 'TMD Risk Assessment'
    },
    {
      id: 'apt-502',
      patientId: 'p-102',
      patientName: 'Simran',
      doctorId: 'd-202',
      doctorName: 'Dr. Krrish',
      specialty: 'Craniofacial Orthopedics & TMD Specialist',
      date: dayjs().add(1, 'day').format('YYYY-MM-DD HH:mm'),
      status: 'ACCEPTED',
      symptoms: 'Jaw locked for 20 minutes yesterday. Severe pain VAS 8.2/10.',
      type: 'Acute TMD Assessment'
    },
    {
      id: 'apt-503',
      patientId: 'p-103',
      patientName: 'Rahul',
      doctorId: 'd-201',
      doctorName: 'Dr. Aditi',
      specialty: 'Radiology & sEMG Diagnostics',
      date: dayjs().add(7, 'day').format('YYYY-MM-DD HH:mm'),
      status: 'PENDING',
      symptoms: 'Mild clicking on left side. No acute symptoms.',
      type: 'Routine Check'
    }
  ]);

  // 4. Prescriptions
  const [prescriptions, setPrescriptions] = useState([
    {
      id: 'rx-1',
      patientId: 'p-101',
      medicine: 'Isometric Jaw Resistance Exercises',
      dosage: '10 mins • 3x Daily (Post-meals)',
      status: 'ACTIVE',
      refills: 4,
      doctor: 'Dr. Aditi'
    },
    {
      id: 'rx-2',
      patientId: 'p-102',
      medicine: 'Night Bruxism Occlusal Guard & Muscle Relaxants',
      dosage: 'Wear during sleep (Nightly)',
      status: 'ACTIVE',
      refills: 2,
      doctor: 'Dr. Krrish'
    }
  ]);

  // 5. Doctor Messages
  const [doctorMessages, setDoctorMessages] = useState([
    {
      id: 'msg-1',
      patientId: 'p-101',
      sender: 'Dr. Aditi',
      date: '2026-08-03 14:20',
      message: 'Your latest sEMG Masseter Asymmetry Index is 38.1%. Continue your isometric jaw relaxation routine.',
      actionRequired: 'Log Daily Jaw Pain VAS'
    }
  ]);

  // 6. Medical Records
  const [medicalRecords, setMedicalRecords] = useState([
    {
      id: 'rec-901',
      patientId: 'p-101',
      title: 'TMD Multimodal Session — Baseline Assessment',
      fileType: 'PDF',
      fileUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=1000',
      uploadedBy: 'Dr. Aditi',
      uploadedAt: '2026-08-01',
      notes: 'Session SESS-1042: sEMG Masseter RMS 142.5 µV. Max Opening 34.5 mm. Right TMJ click at 1.4s (64.2 dB).'
    },
    {
      id: 'rec-902',
      patientId: 'p-102',
      title: 'Acute TMD Assessment — Jaw Lock Episode',
      fileType: 'PDF',
      fileUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000',
      uploadedBy: 'Dr. Krrish',
      uploadedAt: '2026-08-03',
      notes: 'Session SESS-1043: Severe masseter asymmetry (54.7%). Multiple crepitus events. Night guard prescribed.'
    }
  ]);

  // 7. Medical Timelines
  const [timelines, setTimelines] = useState({
    'p-101': [
      {
        id: 't-1',
        date: '2026-08-01',
        title: 'Multimodal Sensor Session SESS-1042',
        doctor: 'Dr. Aditi',
        category: 'sEMG & Kinematics',
        details: 'TMD Risk Score calculated at 68 (MODERATE). sEMG Masseter asymmetry 38.1%, right joint click at 1.4s (64.2 dB).'
      }
    ],
    'p-102': [
      {
        id: 't-10',
        date: '2026-08-03',
        title: 'Emergency Jaw Locking Evaluation',
        doctor: 'Dr. Krrish',
        category: 'High Risk Triage',
        details: 'TMD Risk Score 84 (HIGH). Max opening restricted to 28.0 mm.'
      }
    ]
  });

  // 8. Emergency Alerts
  const [emergencyAlerts, setEmergencyAlerts] = useState([
    {
      id: 'emg-701',
      patientId: 'p-102',
      patientName: 'Simran',
      assignedDoctor: 'Dr. Krrish',
      location: 'Specialized Suite 2',
      status: 'ACTIVE',
      triggeredAt: dayjs().subtract(10, 'minute').format('YYYY-MM-DD HH:mm:ss'),
      reason: 'Acute Bilateral Jaw Lock & High Pain (VAS 8.2/10)'
    }
  ]);

  // Optionally load live data from backend when available
  useEffect(() => {
    const token = localStorage.getItem('spandana_token');
    if (!token) return;

    // Fetch doctors from backend
    fetch('http://localhost:8000/api/v1/manager/analytics', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.recent_emergencies) {
          // Sync live alerts if manager backend responds
        }
      })
      .catch(() => {
        // Fallback to initial state
      });
  }, []);

  // Handlers
  const triggerEmergencyAlert = (patient, reason = 'Patient Triggered TMD SOS Escalation') => {
    const token = localStorage.getItem('spandana_token');
    if (token) {
      fetch('http://localhost:8000/api/v1/patient/emergency', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      }).catch(() => {});
    }

    const newAlert = {
      id: `emg-${Date.now()}`,
      patientId: patient.id || patient.key,
      patientName: patient.name,
      assignedDoctor: patient.assignedDoctorName || 'Dr. Aditi',
      location: patient.location || 'Suite 1',
      status: 'ACTIVE',
      triggeredAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      reason: reason
    };
    setEmergencyAlerts((prev) => [newAlert, ...prev]);
    return newAlert;
  };

  const resolveEmergencyAlert = (alertId) => {
    setEmergencyAlerts((prev) =>
      prev.map((item) =>
        item.id === alertId ? { ...item, status: 'RESOLVED', resolvedAt: dayjs().format('HH:mm:ss') } : item
      )
    );
  };

  const acknowledgeEmergencyAlert = (alertId) => {
    setEmergencyAlerts((prev) =>
      prev.map((item) =>
        item.id === alertId ? { ...item, status: 'ACKNOWLEDGED' } : item
      )
    );
  };

  const bookAppointment = (newAptData) => {
    const apt = {
      id: `apt-${Date.now()}`,
      patientId: newAptData.patientId,
      patientName: newAptData.patientName,
      doctorId: newAptData.doctorId,
      doctorName: newAptData.doctorName,
      specialty: newAptData.specialty,
      date: newAptData.date,
      status: 'PENDING',
      symptoms: newAptData.symptoms,
      type: newAptData.type || 'TMD Assessment'
    };
    setAppointments((prev) => [apt, ...prev]);
    return apt;
  };

  const updateAppointmentStatus = (aptId, newStatus) => {
    setAppointments((prev) =>
      prev.map((apt) => (apt.id === aptId ? { ...apt, status: newStatus } : apt))
    );
  };

  const uploadMedicalRecord = (recordData) => {
    const newRec = {
      id: `rec-${Date.now()}`,
      patientId: recordData.patientId,
      title: recordData.title,
      fileType: recordData.fileType || 'PDF',
      fileUrl: recordData.fileUrl || 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000',
      uploadedBy: recordData.uploadedBy,
      uploadedAt: dayjs().format('YYYY-MM-DD'),
      notes: recordData.notes
    };
    setMedicalRecords((prev) => [newRec, ...prev]);
  };

  const assignPatientsToDoctor = (doctorId, patientIds) => {
    const targetDoc = doctors.find((d) => d.id === doctorId);
    if (!targetDoc) return;

    setPatients((prev) =>
      prev.map((p) =>
        patientIds.includes(p.id)
          ? { ...p, assignedDoctorId: doctorId, assignedDoctorName: targetDoc.name }
          : p
      )
    );
  };

  const addDoctor = (docData) => {
    const newDoc = {
      id: `d-${Date.now()}`,
      name: docData.name,
      specialization: docData.specialization,
      email: docData.email,
      status: 'Active',
      assignedPatientsCount: 0,
      schedule: ['09:00 - 17:00']
    };
    setDoctors((prev) => [...prev, newDoc]);
  };

  const toggleDoctorStatus = (doctorId) => {
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId
          ? { ...d, status: d.status === 'Active' ? 'Deactivated' : 'Active' }
          : d
      )
    );
  };

  return (
    <DataContext.Provider
      value={{
        doctors,
        patients,
        appointments,
        prescriptions,
        doctorMessages,
        medicalRecords,
        timelines,
        emergencyAlerts,
        triggerEmergencyAlert,
        resolveEmergencyAlert,
        acknowledgeEmergencyAlert,
        bookAppointment,
        updateAppointmentStatus,
        uploadMedicalRecord,
        assignPatientsToDoctor,
        addDoctor,
        toggleDoctorStatus
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => useContext(DataContext);
