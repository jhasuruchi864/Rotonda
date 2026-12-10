import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { DISHES } from "@/data/dishes";
import {
  Ingredient,
  PurchaseOrder,
  Supplier,
  WastageRecord,
  readInventoryStore,
  syncInventoryAlerts,
  writeInventoryStore,
} from "@/lib/inventory-db";

export async function GET() {
  try {
    const store = await readInventoryStore();
    syncInventoryAlerts(store);

    const activeIngredients = store.ingredients.filter((i) => i.active);
    const totalValue = Number(
      activeIngredients
        .reduce((sum, i) => sum + i.currentStock * i.purchasePrice, 0)
        .toFixed(2)
    );
    const lowStockCount = activeIngredients.filter(
      (i) => i.currentStock > 0 && i.currentStock <= i.minStock
    ).length;
    const outOfStockCount = activeIngredients.filter((i) => i.currentStock <= 0).length;

    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const expiringSoonCount = activeIngredients.filter(
      (i) => i.expiryDate && new Date(i.expiryDate) <= soon
    ).length;

    const dishAvailability = DISHES.map((dish) => {
      const recipe = store.recipes.find((r) => r.dishId === dish.id);
      if (!recipe || recipe.ingredients.length === 0) {
        return { dishId: dish.id, name: dish.name, canPrepare: true, missing: [] as string[] };
      }
      const missing: string[] = [];
      for (const reqItem of recipe.ingredients) {
        const ing = store.ingredients.find((i) => i.id === reqItem.ingredientId);
        const expired = ing?.expiryDate ? new Date(ing.expiryDate) < now : false;
        if (!ing || !ing.active || expired || ing.currentStock < reqItem.quantity) {
          missing.push(ing?.name || reqItem.ingredientId);
        }
      }
      return {
        dishId: dish.id,
        name: dish.name,
        canPrepare: missing.length === 0,
        missing,
      };
    });

    return NextResponse.json({
      ...store,
      summary: {
        totalIngredients: activeIngredients.length,
        totalValue,
        lowStockCount,
        outOfStockCount,
        expiringSoonCount,
      },
      dishAvailability,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load inventory." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action;
    const store = await readInventoryStore();
    const now = new Date().toISOString();

    if (action === "add_ingredient") {
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      const category = typeof body?.category === "string" ? body.category.trim() : "General";
      const unit = body?.unit || "kg";
      const currentStock = Math.max(0, Number(body?.currentStock) || 0);
      const minStock = Math.max(0, Number(body?.minStock) || 0);
      const purchasePrice = Math.max(0, Number(body?.purchasePrice) || 0);
      const storageLocation =
        typeof body?.storageLocation === "string" ? body.storageLocation.trim() : "Main Pantry";

      if (!name) {
        return NextResponse.json({ error: "Ingredient name is required." }, { status: 400 });
      }

      const ing: Ingredient = {
        id: `ING-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        name,
        category,
        unit,
        currentStock,
        minStock,
        purchasePrice,
        supplierId: typeof body?.supplierId === "string" ? body.supplierId : undefined,
        expiryDate: typeof body?.expiryDate === "string" && body.expiryDate ? body.expiryDate : undefined,
        storageLocation,
        active: true,
        updatedAt: now,
      };

      store.ingredients.unshift(ing);
      if (currentStock > 0) {
        store.transactions.unshift({
          id: `STK-${Date.now()}`,
          ingredientId: ing.id,
          ingredientName: ing.name,
          quantityChanged: currentStock,
          type: "ADJUSTMENT",
          reason: "Initial stock",
          staff: "Admin",
          createdAt: now,
        });
      }

      syncInventoryAlerts(store);
      await writeInventoryStore(store);
      return NextResponse.json({ ingredient: ing }, { status: 201 });
    }

    if (action === "add_supplier") {
      const name = typeof body?.name === "string" ? body.name.trim() : "";
      if (!name) {
        return NextResponse.json({ error: "Supplier name is required." }, { status: 400 });
      }
      const supplier: Supplier = {
        id: `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        name,
        contactPerson: String(body?.contactPerson || ""),
        phone: String(body?.phone || ""),
        email: String(body?.email || ""),
        address: String(body?.address || ""),
      };
      store.suppliers.unshift(supplier);
      await writeInventoryStore(store);
      return NextResponse.json({ supplier }, { status: 201 });
    }

    if (action === "create_po") {
      const supplier = store.suppliers.find((s) => s.id === body?.supplierId);
      const ing = store.ingredients.find((i) => i.id === body?.ingredientId);
      const qty = Number(body?.quantity);
      const unitPrice = Number(body?.unitPrice ?? ing?.purchasePrice ?? 0);

      if (!supplier || !ing || !Number.isFinite(qty) || qty <= 0) {
        return NextResponse.json({ error: "Valid supplier, ingredient, and quantity required." }, { status: 400 });
      }

      const po: PurchaseOrder = {
        id: `PO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        supplierId: supplier.id,
        supplierName: supplier.name,
        items: [
          {
            ingredientId: ing.id,
            ingredientName: ing.name,
            quantity: qty,
            unitPrice,
          },
        ],
        totalCost: Number((qty * unitPrice).toFixed(2)),
        status: "PENDING",
        createdAt: now,
      };
      store.purchaseOrders.unshift(po);
      await writeInventoryStore(store);
      return NextResponse.json({ purchaseOrder: po }, { status: 201 });
    }

    if (action === "record_wastage") {
      const ing = store.ingredients.find((i) => i.id === body?.ingredientId);
      const qty = Number(body?.quantity);
      const reason = typeof body?.reason === "string" ? body.reason.trim() : "Spoilage";
      if (!ing || !Number.isFinite(qty) || qty <= 0) {
        return NextResponse.json({ error: "Valid ingredient and quantity required." }, { status: 400 });
      }

      const actualDeduct = Math.min(ing.currentStock, qty);
      ing.currentStock = Number((ing.currentStock - actualDeduct).toFixed(3));
      ing.updatedAt = now;

      const record: WastageRecord = {
        id: `WST-${Date.now()}`,
        ingredientId: ing.id,
        ingredientName: ing.name,
        quantity: actualDeduct,
        reason,
        estimatedLoss: Number((actualDeduct * ing.purchasePrice).toFixed(2)),
        staff: "Admin",
        createdAt: now,
      };
      store.wastage.unshift(record);
      store.transactions.unshift({
        id: `STK-${Date.now()}`,
        ingredientId: ing.id,
        ingredientName: ing.name,
        quantityChanged: -actualDeduct,
        type: "WASTAGE",
        reason,
        staff: "Admin",
        createdAt: now,
      });

      syncInventoryAlerts(store);
      await writeInventoryStore(store);
      return NextResponse.json({ wastage: record }, { status: 201 });
    }

    if (action === "save_recipe") {
      const dishId = body?.dishId;
      const ingredients = Array.isArray(body?.ingredients) ? body.ingredients : [];
      const idx = store.recipes.findIndex((r) => r.dishId === dishId);
      if (idx >= 0) {
        store.recipes[idx] = { dishId, ingredients };
      } else {
        store.recipes.push({ dishId, ingredients });
      }
      await writeInventoryStore(store);
      return NextResponse.json({ recipes: store.recipes });
    }

    return NextResponse.json({ error: "Invalid inventory action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Inventory operation failed." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const store = await readInventoryStore();
    const now = new Date().toISOString();

    if (body?.action === "receive_po") {
      const po = store.purchaseOrders.find((p) => p.id === body?.poId);
      if (!po || po.status === "RECEIVED") {
        return NextResponse.json({ error: "Pending purchase order not found." }, { status: 404 });
      }
      po.status = "RECEIVED";
      po.receivedAt = now;

      for (const item of po.items) {
        const ing = store.ingredients.find((i) => i.id === item.ingredientId);
        if (ing) {
          ing.currentStock = Number((ing.currentStock + item.quantity).toFixed(3));
          ing.updatedAt = now;
          store.transactions.unshift({
            id: `STK-${Date.now()}-${ing.id}`,
            ingredientId: ing.id,
            ingredientName: ing.name,
            quantityChanged: item.quantity,
            type: "PURCHASE",
            reason: `Received ${po.id} from ${po.supplierName}`,
            staff: "Admin",
            createdAt: now,
          });
        }
      }

      syncInventoryAlerts(store);
      await writeInventoryStore(store);
      return NextResponse.json({ purchaseOrder: po });
    }

    if (body?.action === "resolve_alert") {
      const alert = store.alerts.find((a) => a.id === body?.alertId);
      if (alert) {
        alert.resolved = true;
        await writeInventoryStore(store);
      }
      return NextResponse.json({ resolved: true });
    }

    if (body?.action === "toggle_ingredient") {
      const ing = store.ingredients.find((i) => i.id === body?.ingredientId);
      if (ing) {
        ing.active = !ing.active;
        ing.updatedAt = now;
        await writeInventoryStore(store);
      }
      return NextResponse.json({ ingredient: ing });
    }

    return NextResponse.json({ error: "Invalid update action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to update inventory." }, { status: 500 });
  }
}
