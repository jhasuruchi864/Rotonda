import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, readQrStore, writeQrStore } from "@/lib/qr-orders-db";
import {
  evaluateTier,
  getOrCreateMember,
  readLoyaltyStore,
  writeLoyaltyStore,
} from "@/lib/loyalty-db";
import {
  readInventoryStore,
  syncInventoryAlerts,
  writeInventoryStore,
} from "@/lib/inventory-db";

const ALLOWED_STATUSES = new Set<OrderStatus>([
  "RECEIVED",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "SERVED",
  "CANCELLED",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const status = body?.status as OrderStatus;

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }

    const store = await readQrStore();
    const idx = store.orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const current = store.orders[idx];
    if (current.status === status) {
      return NextResponse.json({ order: current });
    }

    const now = new Date().toISOString();
    const history = Array.isArray(current.statusHistory)
      ? [...current.statusHistory, { status, timestamp: now }]
      : [{ status, timestamp: now }];

    store.orders[idx] = {
      ...current,
      status,
      statusHistory: history,
      updatedAt: now,
    };
    await writeQrStore(store);

    // Automatic inventory deduction on CONFIRMED / restoration on CANCELLED
    if (status === "CONFIRMED" || status === "CANCELLED") {
      const inv = await readInventoryStore();
      const alreadyDeducted = inv.deductedOrderIds.includes(current.id);

      if (status === "CONFIRMED" && !alreadyDeducted) {
        let changed = false;
        for (const item of current.items) {
          const recipe = inv.recipes.find((r) => r.dishId === item.dishId);
          if (!recipe) continue;
          for (const reqIng of recipe.ingredients) {
            const ing = inv.ingredients.find((i) => i.id === reqIng.ingredientId);
            if (!ing) continue;
            const deduct = Number((reqIng.quantity * item.quantity).toFixed(3));
            ing.currentStock = Math.max(0, Number((ing.currentStock - deduct).toFixed(3)));
            ing.updatedAt = now;
            inv.transactions.unshift({
              id: `STK-${Date.now()}-${ing.id}`,
              ingredientId: ing.id,
              ingredientName: ing.name,
              quantityChanged: -deduct,
              type: "ORDER_DEDUCTION",
              reason: `Order ${current.id} (${item.quantity}x ${item.name})`,
              staff: "Kitchen",
              orderId: current.id,
              createdAt: now,
            });
            changed = true;
          }
        }
        if (changed) {
          inv.deductedOrderIds.push(current.id);
          syncInventoryAlerts(inv);
          await writeInventoryStore(inv);
        }
      } else if (status === "CANCELLED" && alreadyDeducted) {
        for (const item of current.items) {
          const recipe = inv.recipes.find((r) => r.dishId === item.dishId);
          if (!recipe) continue;
          for (const reqIng of recipe.ingredients) {
            const ing = inv.ingredients.find((i) => i.id === reqIng.ingredientId);
            if (!ing) continue;
            const restore = Number((reqIng.quantity * item.quantity).toFixed(3));
            ing.currentStock = Number((ing.currentStock + restore).toFixed(3));
            ing.updatedAt = now;
            inv.transactions.unshift({
              id: `STK-${Date.now()}-${ing.id}`,
              ingredientId: ing.id,
              ingredientName: ing.name,
              quantityChanged: restore,
              type: "ORDER_RESTORE",
              reason: `Cancelled Order ${current.id}`,
              staff: "Kitchen",
              orderId: current.id,
              createdAt: now,
            });
          }
        }
        inv.deductedOrderIds = inv.deductedOrderIds.filter((oid) => oid !== current.id);
        syncInventoryAlerts(inv);
        await writeInventoryStore(inv);
      }
    }

    // Award loyalty points automatically when order is SERVED
    if (status === "SERVED" && current.memberEmail) {
      const loyalty = await readLoyaltyStore();
      const member = getOrCreateMember(loyalty, current.memberEmail);
      if (!member.creditedOrderIds.includes(current.id)) {
        const tierCfg = loyalty.tierConfigs.find((t) => t.tier === member.tier);
        const rate = tierCfg?.pointsPerDollar ?? 10;
        const earned = Math.max(1, Math.round(current.total * rate));

        member.creditedOrderIds.push(current.id);
        member.availablePoints += earned;
        member.lifetimePoints += earned;
        member.totalSpent = Number((member.totalSpent + current.total).toFixed(2));
        member.completedOrders += 1;
        member.transactions.unshift({
          id: `TX-${Date.now()}`,
          type: "EARN",
          points: earned,
          description: `Earned from Order ${current.id}`,
          orderId: current.id,
          createdAt: now,
        });

        const newTier = evaluateTier(member.totalSpent, loyalty.tierConfigs);
        if (newTier !== member.tier) {
          member.tier = newTier;
          member.tierHistory.unshift({
            tier: newTier,
            reason: `Upgraded after reaching $${member.totalSpent.toFixed(2)} spend`,
            timestamp: now,
          });
        }
        await writeLoyaltyStore(loyalty);
      }
    }

    return NextResponse.json({ order: store.orders[idx] });
  } catch {
    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  }
}
