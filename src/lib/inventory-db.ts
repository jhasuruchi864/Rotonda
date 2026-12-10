import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Dish } from "@/data/dishes";

export type InventoryUnit = "kg" | "gram" | "litre" | "ml" | "pieces";

export interface Ingredient {
  id: string;
  name: string;
  category: string;
  unit: InventoryUnit;
  currentStock: number;
  minStock: number;
  purchasePrice: number;
  supplierId?: string;
  expiryDate?: string;
  storageLocation: string;
  active: boolean;
  updatedAt: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
}

export interface Recipe {
  dishId: Dish["id"];
  ingredients: RecipeIngredient[];
}

export type StockTransactionType =
  | "PURCHASE"
  | "ORDER_DEDUCTION"
  | "ORDER_RESTORE"
  | "WASTAGE"
  | "ADJUSTMENT";

export interface StockTransaction {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantityChanged: number;
  type: StockTransactionType;
  reason: string;
  staff: string;
  orderId?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  items: { ingredientId: string; ingredientName: string; quantity: number; unitPrice: number }[];
  totalCost: number;
  status: "PENDING" | "RECEIVED";
  createdAt: string;
  receivedAt?: string;
}

export interface WastageRecord {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  reason: string;
  estimatedLoss: number;
  staff: string;
  createdAt: string;
}

export interface InventoryAlert {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: "LOW_STOCK" | "OUT_OF_STOCK" | "EXPIRING_SOON" | "EXPIRED";
  message: string;
  recommendedReorder: number;
  resolved: boolean;
  createdAt: string;
}

export interface InventoryStore {
  ingredients: Ingredient[];
  recipes: Recipe[];
  transactions: StockTransaction[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  wastage: WastageRecord[];
  alerts: InventoryAlert[];
  deductedOrderIds: string[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "inventory.json");

export async function readInventoryStore(): Promise<InventoryStore> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<InventoryStore>;
    return {
      ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : [],
      purchaseOrders: Array.isArray(parsed.purchaseOrders) ? parsed.purchaseOrders : [],
      wastage: Array.isArray(parsed.wastage) ? parsed.wastage : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      deductedOrderIds: Array.isArray(parsed.deductedOrderIds) ? parsed.deductedOrderIds : [],
    };
  } catch {
    return {
      ingredients: [],
      recipes: [],
      transactions: [],
      suppliers: [],
      purchaseOrders: [],
      wastage: [],
      alerts: [],
      deductedOrderIds: [],
    };
  }
}

export async function writeInventoryStore(store: InventoryStore): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(store, null, 2), "utf8");
}

export function syncInventoryAlerts(store: InventoryStore): void {
  const now = new Date();
  const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  for (const ing of store.ingredients) {
    if (!ing.active) continue;

    const addAlertIfNew = (
      type: InventoryAlert["type"],
      message: string,
      recommendedReorder: number
    ) => {
      const exists = store.alerts.some(
        (a) => a.ingredientId === ing.id && a.type === type && !a.resolved
      );
      if (!exists) {
        store.alerts.unshift({
          id: `ALT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
          ingredientId: ing.id,
          ingredientName: ing.name,
          type,
          message,
          recommendedReorder,
          resolved: false,
          createdAt: now.toISOString(),
        });
      }
    };

    if (ing.currentStock <= 0) {
      addAlertIfNew(
        "OUT_OF_STOCK",
        `${ing.name} is out of stock (0 ${ing.unit}).`,
        Math.max(10, ing.minStock * 2)
      );
    } else if (ing.currentStock <= ing.minStock) {
      addAlertIfNew(
        "LOW_STOCK",
        `${ing.name} is low (${ing.currentStock} ${ing.unit} remaining, min ${ing.minStock}).`,
        Math.max(5, ing.minStock * 2 - ing.currentStock)
      );
    }

    if (ing.expiryDate) {
      const exp = new Date(ing.expiryDate);
      if (exp < now) {
        addAlertIfNew("EXPIRED", `${ing.name} expired on ${ing.expiryDate}.`, 0);
      } else if (exp <= soon) {
        addAlertIfNew("EXPIRING_SOON", `${ing.name} expires on ${ing.expiryDate}.`, 0);
      }
    }
  }
}
