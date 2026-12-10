import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, readQrStore, writeQrStore } from "@/lib/qr-orders-db";
import {
  evaluateTier,
  getOrCreateMember,
  readLoyaltyStore,
  writeLoyaltyStore,
} from "@/lib/loyalty-db";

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
