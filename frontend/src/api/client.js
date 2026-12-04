/**
 * Thin fetch wrapper for the Spandana backend.
 * Every call carries the saved JWT and surfaces the API's `detail` message
 * as a normal Error, so pages can just try/catch and show err.message.
 */

export const API_BASE = 'http://localhost:8000/api/v1';

function authHeaders() {
  const token = localStorage.getItem('spandana_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        // The browser sets its own Content-Type for file uploads.
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...authHeaders(),
      },
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (networkError) {
    throw new Error('Cannot reach the server. Is the backend running on port 8000?');
  }

  if (res.status === 401) {
    // Login expired or the account is gone: sign out and ask again.
    ['spandana_token', 'spandana_user', 'spandana_role'].forEach((k) => localStorage.removeItem(k));
    window.location.assign('/login');
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = data.detail;
    // FastAPI validation errors arrive as an array of {msg, loc}
    const message = Array.isArray(detail)
      ? detail.map((d) => d.msg).join('; ')
      : detail || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}

export const managerApi = {
  getOverview: () => request('/manager/analytics'),
  getDirectory: () => request('/manager/users'),
  getAppointments: () => request('/manager/appointments'),
  getEmergencies: () => request('/manager/emergencies'),

  createPatient: (patient) =>
    request('/manager/patients', { method: 'POST', body: patient }),

  assignDoctor: (patientId, doctorId) =>
    request('/manager/assign-doctor', {
      method: 'POST',
      body: { patient_id: patientId, doctor_id: doctorId },
    }),

  createDoctor: (doctor) =>
    request('/manager/doctors', { method: 'POST', body: doctor }),

  setDoctorStatus: (doctorId, isActive) =>
    request(`/manager/doctors/${doctorId}/status`, {
      method: 'PATCH',
      body: { is_active: isActive },
    }),

  createAppointment: (appointment) =>
    request('/manager/appointments', { method: 'POST', body: appointment }),

  updateAppointment: (appointmentId, changes) =>
    request(`/manager/appointments/${appointmentId}`, {
      method: 'PATCH',
      body: changes,
    }),

  resolveEmergency: (alertId) =>
    request(`/manager/emergencies/${alertId}`, {
      method: 'PATCH',
      body: { status: 'RESOLVED' },
    }),
};

export const doctorApi = {
  getPatients: () => request('/doctor/patients'),
  getAppointments: () => request('/doctor/appointments'),
  getEmergencies: () => request('/doctor/emergencies'),
  getPatientRecords: (patientId) => request(`/doctor/patients/${patientId}/records`),

  // Booking here writes to the same appointments table the manager reads,
  // which is what keeps the two dashboards in step.
  bookAppointment: (appointment) =>
    request('/doctor/appointments', { method: 'POST', body: appointment }),

  updateAppointment: (appointmentId, changes) =>
    request(`/doctor/appointments/${appointmentId}`, {
      method: 'PATCH',
      body: changes,
    }),

  /** Multipart, so it bypasses the JSON request helper. */
  uploadRecord: async ({ patientId, title, doctorNotes, sessionPayload, file }) => {
    const form = new FormData();
    form.append('patient_id', patientId);
    form.append('title', title);
    if (doctorNotes) form.append('doctor_notes', doctorNotes);
    if (sessionPayload) form.append('session_payload', JSON.stringify(sessionPayload));
    if (file) form.append('file', file);

    const res = await fetch(`${API_BASE}/doctor/records/upload`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `Upload failed (${res.status})`);
    }
    return res.json();
  },
};

export const patientApi = {
  getDashboard: () => request('/patient/dashboard'),
  getScreenings: () => request('/patient/screenings'),
  getAppointments: () => request('/patient/appointments'),
  getDoctors: () => request('/patient/doctors'),
  getRecords: () => request('/patient/records'),
  bookAppointment: (appointment) =>
    request('/patient/appointments', { method: 'POST', body: appointment }),
  raiseEmergency: (reason) =>
    request('/patient/emergency', { method: 'POST', body: { reason } }),
};

export const screeningApi = {
  getPatients: () => request('/screenings/patients'),
  getForPatient: (patientId) => request(`/screenings?patient_id=${patientId}`),
  upload: ({ patientId, age, sex, bruxism, file }) => {
    const form = new FormData();
    form.append('patient_id', patientId);
    form.append('age', age);
    form.append('sex', sex);
    form.append('bruxism', bruxism);
    form.append('file', file);
    return request('/screenings', { method: 'POST', body: form });
  },
};
