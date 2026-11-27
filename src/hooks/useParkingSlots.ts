import { useEffect, useState } from 'react';
import { subscribeParkingSlots } from '../services/parkingService';
import { subscribeSlotReservationsByDate } from '../services/bookingService';
import { ParkingSlot, SlotReservationBlock } from '../types';

export function useParkingSlots(selectedDate?: string) {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [reservationBlocks, setReservationBlocks] = useState<SlotReservationBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeParkingSlots(
      (data) => {
        setSlots(data);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedDate) {
      setReservationBlocks([]);
      return;
    }
    const unsubscribe = subscribeSlotReservationsByDate(
      selectedDate,
      (blocks) => setReservationBlocks(blocks),
      (err) => setError(err.message)
    );
    return () => unsubscribe();
  }, [selectedDate]);

  return { slots, reservationBlocks, loading, error };
}
