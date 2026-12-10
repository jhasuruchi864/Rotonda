import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, readQrStore, writeQrStore } from "@/lib/qr-orders-db";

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

    return NextResponse.json({ order: store.orders[idx] });
  } catch {
    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  }
}
