import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { DISHES, Dish } from "@/data/dishes";
import { RESTAURANT_TABLES } from "@/lib/reservations-db";

export type OrderStatus =
  | "RECEIVED"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "CANCELLED";

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
}

export interface TableQR {
  tableId: string;
  tableName: string;
  capacity: number;
  zone: string;
  token: string;
  active: boolean;
  createdAt: string;
}

export interface QrOrderItem {
  dishId: Dish["id"];
  name: string;
  price: number;
  quantity: number;
}

export interface QrOrder {
  id: string;
  tableId: string;
  tableName: string;
  token: string;
  orderAccessToken?: string;
  items: QrOrderItem[];
  instructions: string;
  subtotal: number;
  tax: number;
  discountAmount?: number;
  total: number;
  memberEmail?: string;
  appliedCouponCode?: string;
  status: OrderStatus;
  estimatedPrepMinutes?: number;
  statusHistory?: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

interface QrOrdersStore {
  tableQRs: TableQR[];
  orders: QrOrder[];
  menuAvailability: Record<string, boolean>;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "qr-orders.json");

function defaultAvailability(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const d of DISHES) {
    map[d.id] = true;
  }
  return map;
}

export async function readQrStore(): Promise<QrOrdersStore> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<QrOrdersStore>;
    return {
      tableQRs: Array.isArray(parsed.tableQRs) ? parsed.tableQRs : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      menuAvailability: {
        ...defaultAvailability(),
        ...(parsed.menuAvailability || {}),
      },
    };
  } catch {
    return {
      tableQRs: [],
      orders: [],
      menuAvailability: defaultAvailability(),
    };
  }
}

export async function writeQrStore(store: QrOrdersStore): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(store, null, 2), "utf8");
}

export function generateQrToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

export function generateOrderId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ORD-${code}`;
}

export function getTableMeta(tableId: string) {
  return RESTAURANT_TABLES.find((t) => t.id === tableId);
}
