import { useState, useEffect, useCallback } from 'react';
import { managerApi } from '../api/client';
import { usePolling } from './usePolling';

/**
 * Live manager data straight from the database.
 *
 * Every mutation writes to the API and then reloads, so what you see on screen
 * is always what is actually stored — nothing here is kept only in React state.
 */
export function useManagerData() {
  const [overview, setOverview] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      const [overviewData, directory, appointmentData, emergencyData] = await Promise.all([
        managerApi.getOverview(),
        managerApi.getDirectory(),
        managerApi.getAppointments(),
        managerApi.getEmergencies(),
      ]);
      setOverview(overviewData);
      setPatients(directory.patients);
      setDoctors(directory.doctors);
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

  // Keep in step with bookings doctors make from their own dashboard.
  usePolling(reload);

  /** Wrap a mutation so the caller gets {ok, error} and the screen refreshes. */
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
    overview,
    patients,
    doctors,
    appointments,
    emergencies,
    loading,
    error,
    reload,

    assignDoctor: (patientId, doctorId) =>
      run(() => managerApi.assignDoctor(patientId, doctorId)),
    createPatient: (patient) => run(() => managerApi.createPatient(patient)),
    createDoctor: (doctor) => run(() => managerApi.createDoctor(doctor)),
    setDoctorStatus: (doctorId, isActive) =>
      run(() => managerApi.setDoctorStatus(doctorId, isActive)),
    scheduleAppointment: (appointment) =>
      run(() => managerApi.createAppointment(appointment)),
    rescheduleAppointment: (appointmentId, changes) =>
      run(() => managerApi.updateAppointment(appointmentId, changes)),
    resolveEmergency: (alertId) => run(() => managerApi.resolveEmergency(alertId)),
  };
}
