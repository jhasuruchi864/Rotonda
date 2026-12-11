import { NextRequest, NextResponse } from "next/server";
import { readQrStore } from "@/lib/qr-orders-db";
import { readReservations } from "@/lib/reservations-db";
import { readLoyaltyStore } from "@/lib/loyalty-db";
import { readInventoryStore } from "@/lib/inventory-db";
import { readReviewsStore } from "@/lib/reviews-db";

export async function GET(req: NextRequest) {
  try {
    const expectedPasscode = process.env.ADMIN_PASSCODE || "ROTONDA-ADMIN";
    const provided = req.headers.get("x-admin-passcode") || "";
    if (provided !== expectedPasscode) {
      return NextResponse.json({ error: "Unauthorized admin access." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "monthly"; // daily | weekly | monthly | yearly | custom
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");

    const now = new Date();
    let startDate = new Date(now);
    let endDate = new Date(now);

    if (range === "daily") {
      startDate.setHours(0, 0, 0, 0);
    } else if (range === "weekly") {
      startDate.setDate(now.getDate() - 7);
    } else if (range === "yearly") {
      startDate.setFullYear(now.getFullYear() - 1);
    } else if (range === "custom" && startParam && endParam) {
      startDate = new Date(startParam);
      endDate = new Date(endParam);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate.setDate(now.getDate() - 30);
    }

    const [qrStore, reservations, loyalty, inventory, reviewsStore] = await Promise.all([
      readQrStore(),
      readReservations(),
      readLoyaltyStore(),
      readInventoryStore(),
      readReviewsStore(),
    ]);

    const inRange = (iso: string) => {
      const d = new Date(iso);
      return d >= startDate && d <= endDate;
    };

    const ordersInRange = qrStore.orders.filter((o) => inRange(o.createdAt));
    const validOrders = ordersInRange.filter((o) => o.status !== "CANCELLED");
    const completedOrders = ordersInRange.filter((o) => o.status === "SERVED");
    const cancelledOrders = ordersInRange.filter((o) => o.status === "CANCELLED");
    const pendingOrders = ordersInRange.filter(
      (o) => o.status !== "SERVED" && o.status !== "CANCELLED"
    );

    const totalRevenue = Number(
      validOrders.reduce((sum, o) => sum + o.total, 0).toFixed(2)
    );
    const averageOrderValue =
      validOrders.length > 0 ? Number((totalRevenue / validOrders.length).toFixed(2)) : 0;

    const wastageLoss = inventory.wastage
      .filter((w) => inRange(w.createdAt))
      .reduce((sum, w) => sum + w.estimatedLoss, 0);
    const purchaseCost = inventory.purchaseOrders
      .filter((p) => p.status === "RECEIVED" && p.receivedAt && inRange(p.receivedAt))
      .reduce((sum, p) => sum + p.totalCost, 0);
    const estimatedProfit = Number((totalRevenue - wastageLoss - purchaseCost).toFixed(2));

    // Revenue by day
    const revenueByDayMap: Record<string, number> = {};
    for (const o of validOrders) {
      const day = o.createdAt.slice(0, 10);
      revenueByDayMap[day] = Number(((revenueByDayMap[day] || 0) + o.total).toFixed(2));
    }
    const revenueSeries = Object.entries(revenueByDayMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue }));

    // Top dishes
    const dishMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const o of validOrders) {
      for (const item of o.items) {
        if (!dishMap[item.dishId]) {
          dishMap[item.dishId] = { name: item.name, quantity: 0, revenue: 0 };
        }
        dishMap[item.dishId].quantity += item.quantity;
        dishMap[item.dishId].revenue = Number(
          (dishMap[item.dishId].revenue + item.price * item.quantity).toFixed(2)
        );
      }
    }
    const topDishes = Object.values(dishMap).sort((a, b) => b.revenue - a.revenue);

    const reservationsInRange = reservations.filter((r) => inRange(r.createdAt));
    const activeCustomers = loyalty.members.length;
    const returningCustomers = loyalty.members.filter((m) => m.completedOrders > 1).length;

    const visibleReviews = reviewsStore.reviews.filter((r) => !r.hidden);
    const avgRating =
      visibleReviews.length > 0
        ? Number(
            (
              visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length
            ).toFixed(1)
          )
        : 0;

    return NextResponse.json({
      kpis: {
        totalRevenue,
        totalOrders: ordersInRange.length,
        completedOrders: completedOrders.length,
        cancelledOrders: cancelledOrders.length,
        pendingOrders: pendingOrders.length,
        averageOrderValue,
        totalReservations: reservationsInRange.length,
        activeCustomers,
        returningCustomers,
        estimatedProfit,
        avgRating,
        totalReviews: visibleReviews.length,
      },
      revenueSeries,
      topDishes,
      inventorySummary: {
        wastageLoss: Number(wastageLoss.toFixed(2)),
        purchaseCost: Number(purchaseCost.toFixed(2)),
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load analytics." }, { status: 500 });
  }
}
