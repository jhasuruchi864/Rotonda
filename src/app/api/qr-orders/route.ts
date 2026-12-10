import { NextRequest, NextResponse } from "next/server";
import { DISHES } from "@/data/dishes";
import {
  QrOrder,
  QrOrderItem,
  generateOrderId,
  generateQrToken,
  readQrStore,
  writeQrStore,
} from "@/lib/qr-orders-db";
import {
  getOrCreateMember,
  readLoyaltyStore,
  writeLoyaltyStore,
} from "@/lib/loyalty-db";

const TAX_RATE = 0.08;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId")?.trim();
    const token = searchParams.get("token")?.trim();
    const access = searchParams.get("access")?.trim();
    const tableToken = searchParams.get("tableToken")?.trim();
    const isKitchen = searchParams.get("kitchen") === "1";
    const isAdmin = searchParams.get("admin") === "1";

    const store = await readQrStore();
    const sorted = [...store.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    if (orderId && (token || access)) {
      const order = sorted.find(
        (o) =>
          o.id === orderId &&
          ((token && o.token === token) || (access && o.orderAccessToken === access))
      );
      if (!order) {
        return NextResponse.json({ error: "Order not found or unauthorized." }, { status: 404 });
      }
      return NextResponse.json({ order });
    }

    if (tableToken) {
      const tableOrders = sorted.filter((o) => o.token === tableToken);
      return NextResponse.json({ orders: tableOrders });
    }

    if (isKitchen) {
      return NextResponse.json({ orders: sorted });
    }

    if (isAdmin) {
      const totalSales = sorted.reduce((sum, o) => sum + o.total, 0);
      const dishCounts: Record<string, { name: string; count: number }> = {};
      for (const o of sorted) {
        for (const item of o.items) {
          if (!dishCounts[item.dishId]) {
            dishCounts[item.dishId] = { name: item.name, count: 0 };
          }
          dishCounts[item.dishId].count += item.quantity;
        }
      }
      const popularDishes = Object.values(dishCounts).sort((a, b) => b.count - a.count);

      return NextResponse.json({
        orders: sorted,
        stats: {
          totalOrders: sorted.length,
          totalSales: Number(totalSales.toFixed(2)),
          activeOrders: sorted.filter((o) => o.status !== "SERVED").length,
          popularDishes,
        },
      });
    }

    return NextResponse.json({ orders: [] });
  } catch {
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const instructions =
      typeof body?.instructions === "string" ? body.instructions.trim().slice(0, 400) : "";
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    const store = await readQrStore();
    const qr = store.tableQRs.find((t) => t.token === token && t.active);
    if (!qr) {
      return NextResponse.json(
        { error: "Invalid or inactive table QR code." },
        { status: 403 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const validatedItems: QrOrderItem[] = [];
    for (const entry of rawItems) {
      const dish = DISHES.find((d) => d.id === entry?.dishId);
      const qty = Number(entry?.quantity);
      if (!dish || !Number.isFinite(qty) || qty < 1 || qty > 20) {
        return NextResponse.json({ error: "Invalid item or quantity." }, { status: 400 });
      }
      if (store.menuAvailability[dish.id] === false) {
        return NextResponse.json(
          { error: `${dish.name} is currently unavailable.` },
          { status: 400 }
        );
      }
      validatedItems.push({
        dishId: dish.id,
        name: dish.name,
        price: dish.price,
        quantity: qty,
      });
    }

    const subtotal = Number(
      validatedItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
    );
    const tax = Number((subtotal * TAX_RATE).toFixed(2));

    const memberEmail =
      typeof body?.memberEmail === "string" ? body.memberEmail.trim().toLowerCase() : "";
    const couponCode =
      typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";

    let discountAmount = 0;
    let appliedCouponCode: string | undefined;

    if (memberEmail && memberEmail.includes("@")) {
      const loyalty = await readLoyaltyStore();
      const member = getOrCreateMember(loyalty, memberEmail);
      const tierCfg = loyalty.tierConfigs.find((t) => t.tier === member.tier);
      if (tierCfg && tierCfg.discountPercent > 0) {
        discountAmount += Number(((subtotal * tierCfg.discountPercent) / 100).toFixed(2));
      }
      if (couponCode) {
        const coupon = member.redeemedCoupons.find(
          (c) => c.code === couponCode && !c.used
        );
        if (coupon) {
          coupon.used = true;
          discountAmount += coupon.discountAmount;
          appliedCouponCode = coupon.code;
        }
      }
      await writeLoyaltyStore(loyalty);
    }

    const total = Number(Math.max(0, subtotal + tax - discountAmount).toFixed(2));
    const now = new Date().toISOString();

    // Compute estimated prep time from actual dish prepTime values
    const estimatedPrepMinutes = validatedItems.reduce((maxMin, item) => {
      const dish = DISHES.find((d) => d.id === item.dishId);
      const mins = dish ? parseInt(dish.prepTime, 10) || 15 : 15;
      return Math.max(maxMin, mins);
    }, 10);

    const order: QrOrder = {
      id: generateOrderId(),
      tableId: qr.tableId,
      tableName: qr.tableName,
      token: qr.token,
      orderAccessToken: generateQrToken(),
      items: validatedItems,
      instructions,
      subtotal,
      tax,
      discountAmount: discountAmount > 0 ? Number(discountAmount.toFixed(2)) : undefined,
      total,
      memberEmail: memberEmail && memberEmail.includes("@") ? memberEmail : undefined,
      appliedCouponCode,
      status: "RECEIVED",
      estimatedPrepMinutes,
      statusHistory: [{ status: "RECEIVED", timestamp: now }],
      createdAt: now,
      updatedAt: now,
    };

    store.orders.push(order);
    await writeQrStore(store);

    return NextResponse.json({ order }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to place order." }, { status: 500 });
  }
}
