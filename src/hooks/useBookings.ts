import { useEffect, useState } from 'react';
import {
  subscribeActivityLogs,
  subscribeAllBookings,
  subscribeAllUsers,
  subscribeUserBookings,
} from '../services/bookingService';
import { ActivityLog, Booking, UserProfile } from '../types';

export function useUserBookings(userId: string | undefined) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setBookings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeUserBookings(
      userId,
      (list) => {
        setBookings(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [userId]);

  return { bookings, loading, error };
}

export function useAdminData(enabled: boolean) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubBookings = subscribeAllBookings((b) => {
      setBookings(b);
      setLoading(false);
    });
    const unsubUsers = subscribeAllUsers((u) => setUsers(u));
    const unsubLogs = subscribeActivityLogs(null, true, (l) => setLogs(l));

    return () => {
      unsubBookings();
      unsubUsers();
      unsubLogs();
    };
  }, [enabled]);

  return { bookings, users, logs, loading };
}

export function useUserActivityLogs(userId: string | undefined) {
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    if (!userId) {
      setLogs([]);
      return;
    }
    const unsub = subscribeActivityLogs(userId, false, setLogs);
    return () => unsub();
  }, [userId]);

  return logs;
}
