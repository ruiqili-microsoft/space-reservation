import { Space, Reservation } from "../types";

const API_BASE = "/api";

export async function fetchSpaces(): Promise<Space[]> {
  const res = await fetch(`${API_BASE}/spaces`);
  if (!res.ok) throw new Error("Failed to fetch spaces");
  return res.json();
}

export async function fetchReservations(date: string): Promise<Reservation[]> {
  const res = await fetch(`${API_BASE}/reservations?date=${date}`);
  if (!res.ok) throw new Error("Failed to fetch reservations");
  return res.json();
}

export async function createReservation(
  reservation: Omit<Reservation, "id" | "createdAt">
): Promise<Reservation> {
  const res = await fetch(`${API_BASE}/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reservation),
  });
  if (res.status === 409) {
    const body = await res.json();
    throw new Error(body.error ?? "Slot already booked");
  }
  if (!res.ok) throw new Error("Failed to create reservation");
  return res.json();
}

export async function deleteReservation(
  date: string,
  id: string
): Promise<void> {
  const res = await fetch(`${API_BASE}/reservations/${id}?date=${date}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to cancel reservation");
}
