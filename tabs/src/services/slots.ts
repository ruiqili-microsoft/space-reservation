import { Space, TimeSlot, Reservation, MAX_CAPACITY } from "../types";

/** Generate time slots for a space on a given day. */
export function generateSlots(
  space: Space,
  reservations: Reservation[]
): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const [openH, openM] = space.openTime.split(":").map(Number);
  const [closeH, closeM] = space.closeTime.split(":").map(Number);
  const openMin = openH * 60 + openM;
  const closeMin = closeH * 60 + closeM;
  const dur = space.slotDurationMin;
  const cap = space.maxCapacity ?? MAX_CAPACITY;

  for (let m = openMin; m + dur <= closeMin; m += dur) {
    const startTime = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const endMin = m + dur;
    const endTime = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
    const slotReservations = reservations.filter(
      (r) => r.spaceId === space.id && r.startTime === startTime
    );
    const totalPeople = slotReservations.reduce((sum, r) => sum + (r.partySize || 1), 0);
    slots.push({ startTime, endTime, reservations: slotReservations, capacity: cap, totalPeople });
  }
  return slots;
}

export function toDateString(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function formatTime(time: string): string {
  return time; // already "HH:MM"
}
