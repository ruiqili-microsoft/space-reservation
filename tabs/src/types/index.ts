export const MAX_CAPACITY = 4;

export interface Space {
  id: string;
  displayName: string;
  location: string;
  slotDurationMin: number;
  openTime: string; // "09:00"
  closeTime: string; // "18:00"
  maxCapacity?: number; // defaults to MAX_CAPACITY
}

export interface Reservation {
  id: string; // "spaceId_HHMM_userHash"
  spaceId: string;
  date: string; // "2026-04-07"
  startTime: string; // "09:00"
  endTime: string; // "09:30"
  userName: string;
  userEmail: string;
  partySize: number; // how many people (1 = just me, 4 = me + 3)
  createdAt: string;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  reservations: Reservation[];
  capacity: number;
  totalPeople: number; // sum of partySize across all reservations
}
