import fs from "node:fs/promises";
import path from "node:path";
import { RESTAURANT_INFO } from "@/data/dishes";

export interface AdminSettings {
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  openingHours: string;
  taxRatePercent: number;
  serviceChargePercent: number;
  autoConfirmReservations: boolean;
  enableQrOrdering: boolean;
  enableAiConcierge: boolean;
  enableLoyaltyPoints: boolean;
  updatedAt: string;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "admin-settings.json");

const DEFAULT_SETTINGS: AdminSettings = {
  restaurantName: RESTAURANT_INFO.name,
  tagline: RESTAURANT_INFO.tagline,
  address: RESTAURANT_INFO.address,
  phone: RESTAURANT_INFO.phone,
  email: RESTAURANT_INFO.email,
  openingHours: RESTAURANT_INFO.hours,
  taxRatePercent: 8,
  serviceChargePercent: 0,
  autoConfirmReservations: true,
  enableQrOrdering: true,
  enableAiConcierge: true,
  enableLoyaltyPoints: true,
  updatedAt: new Date().toISOString(),
};

export async function readAdminSettings(): Promise<AdminSettings> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function writeAdminSettings(settings: AdminSettings): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(settings, null, 2), "utf8");
}
