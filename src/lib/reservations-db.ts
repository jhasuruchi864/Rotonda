import fs from "node:fs/promises";
import path from "node:path";

export type SeatingZone = "indoor" | "outdoor" | "private";

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "ARRIVED"
  | "COMPLETED"
  | "CANCELLED";

export interface RestaurantTable {
  id: string;
  name: string;
  capacity: number;
  zone: SeatingZone;
  x: number; // percentage 0-100 on floor plan
  y: number; // percentage 0-100 on floor plan
}

export interface Reservation {
  id: string;
  tableId: string;
  tableName: string;
  date: string;
  time: string;
  guests: number;
  zone: SeatingZone;
  occasion: string;
  specialRequests: string;
  guestName: string;
  guestEmail: string;
  status: ReservationStatus;
  createdAt: string;
}

export const TIME_SLOTS = [
  "5:30 PM",
  "6:30 PM",
  "7:30 PM",
  "8:30 PM",
  "9:30 PM",
  "10:30 PM",
] as const;

export const RESTAURANT_TABLES: RestaurantTable[] = [
  { id: "T1", name: "Marble Ring 1", capacity: 2, zone: "indoor", x: 20, y: 28 },
  { id: "T2", name: "Marble Ring 2", capacity: 4, zone: "indoor", x: 46, y: 24 },
  { id: "T3", name: "Marble Ring 3", capacity: 4, zone: "indoor", x: 74, y: 28 },
  { id: "T4", name: "Chandelier Booth", capacity: 6, zone: "indoor", x: 32, y: 58 },
  { id: "T5", name: "Terrace Alcove 1", capacity: 2, zone: "outdoor", x: 64, y: 58 },
  { id: "T6", name: "Terrace Alcove 2", capacity: 4, zone: "outdoor", x: 82, y: 66 },
  { id: "T7", name: "Chef's Private Salon", capacity: 8, zone: "private", x: 24, y: 82 },
  { id: "T8", name: "velvet Wine Vault", capacity: 6, zone: "private", x: 58, y: 82 },
];

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "reservations.json");

const ACTIVE_STATUSES = new Set<ReservationStatus>(["PENDING", "CONFIRMED", "ARRIVED"]);

export async function readReservations(): Promise<Reservation[]> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function writeReservations(reservations: Reservation[]): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(reservations, null, 2), "utf8");
}

export function isTableBooked(
  reservations: Reservation[],
  tableId: string,
  date: string,
  time: string
): boolean {
  return reservations.some(
    (r) =>
      r.tableId === tableId &&
      r.date === date &&
      r.time === time &&
      ACTIVE_STATUSES.has(r.status)
  );
}

export function generateBookingId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `RTD-${code}`;
}
