import { useState, useEffect, useCallback } from 'react';
import { managerApi, doctorApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { usePolling } from './usePolling';

/**
 * Emergency alerts visible to the signed-in staff member — every alert for a
 * manager, only their own patients' for a doctor.
 *
 * Patients get nothing here: they raise alerts, they don't monitor them.
 */
export function useAlerts() {
  const { currentUser } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const role = currentUser?.role;

  const reload = useCallback(async () => {
    if (role !== 'SYSTEM_MANAGER' && role !== 'DOCTOR') {
      setAlerts([]);
      return;
    }
    try {
      const data =
        role === 'SYSTEM_MANAGER'
          ? await managerApi.getEmergencies()
          : await doctorApi.getEmergencies();
      setAlerts(data);
    } catch {
      // A failed poll shouldn't blank the banner — keep the last known list.
    }
  }, [role]);

  useEffect(() => {
    reload();
  }, [reload]);

  usePolling(reload);

  return {
    alerts,
    activeAlerts: alerts.filter((a) => a.status === 'ACTIVE'),
    reload,
  };
}
