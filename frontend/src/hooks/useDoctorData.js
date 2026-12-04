import { useState, useEffect, useCallback } from 'react';
import { doctorApi } from '../api/client';
import { usePolling } from './usePolling';

/**
 * Live data for the signed-in doctor, straight from the database.
 *
 * Reads the same appointments table the manager's Assignment Desk writes to,
 * and polls, so a visit booked at the front desk appears here on its own —
 * and a visit booked here appears there.
 */
export function useDoctorData() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      const [patientData, appointmentData, emergencyData] = await Promise.all([
        doctorApi.getPatients(),
        doctorApi.getAppointments(),
        doctorApi.getEmergencies(),
      ]);
      setPatients(patientData);
      setAppointments(appointmentData);
      setEmergencies(emergencyData);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  usePolling(reload);

  const run = useCallback(
    async (fn) => {
      try {
        const result = await fn();
        await reload();
        return { ok: true, result };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [reload]
  );

  return {
    patients,
    appointments,
    emergencies,
    loading,
    error,
    reload,

    bookAppointment: (appointment) => run(() => doctorApi.bookAppointment(appointment)),
    setAppointmentStatus: (appointmentId, status) =>
      run(() => doctorApi.updateAppointment(appointmentId, { status })),
    rescheduleAppointment: (appointmentId, appointmentDate) =>
      run(() => doctorApi.updateAppointment(appointmentId, { appointment_date: appointmentDate })),
  };
}
