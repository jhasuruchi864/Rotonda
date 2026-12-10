"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Bell,
  XCircle,
  AlertTriangle,
  WifiOff,
  Utensils,
} from "lucide-react";
import { RESTAURANT_INFO } from "@/data/dishes";
import type { OrderStatus, QrOrder } from "@/lib/qr-orders-db";

const TIMELINE: { status: OrderStatus; label: string; desc: string }[] = [
  { status: "RECEIVED", label: "Order Placed", desc: "Received by Rotonda" },
  { status: "CONFIRMED", label: "Order Confirmed", desc: "Accepted by kitchen" },
  { status: "PREPARING", label: "Preparing", desc: "Chef is crafting your dishes" },
  { status: "READY", label: "Ready", desc: "Plated & ready to serve" },
  { status: "SERVED", label: "Served / Completed", desc: "Enjoy your meal" },
];

const STATUS_NOTIFICATIONS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Your order has been confirmed by the kitchen!",
  PREPARING: "Our chefs have started preparing your order.",
  READY: "Your order is ready and will be served shortly!",
  SERVED: "Your order has been served. Bon appétit!",
  CANCELLED: "This order has been cancelled.",
};

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const access = searchParams.get("access") || "";

  const [order, setOrder] = React.useState<QrOrder | null>(null);
  const [tableOrders, setTableOrders] = React.useState<QrOrder[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [disconnected, setDisconnected] = React.useState(false);
  const [notification, setNotification] = React.useState<string | null>(null);
  const lastStatusRef = React.useRef<OrderStatus | null>(null);

  const [lookupOrderId, setLookupOrderId] = React.useState("");
  const [lookupAccess, setLookupAccess] = React.useState("");

  React.useEffect(() => {
    if (!orderId || !access) {
      setLoading(false);
      return;
    }

    fetch(
      `/api/qr-orders?orderId=${encodeURIComponent(orderId)}&access=${encodeURIComponent(
        access
      )}`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Unable to load order.");
        setOrder(data.order);
        lastStatusRef.current = data.order.status;

        if (data.order?.token) {
          const histRes = await fetch(
            `/api/qr-orders?tableToken=${encodeURIComponent(data.order.token)}`
          );
          if (histRes.ok) {
            const histData = await histRes.json();
            setTableOrders(histData.orders || []);
          }
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Order not found.");
      })
      .finally(() => setLoading(false));
  }, [orderId, access]);

  // Real-time SSE stream with graceful disconnect handling
  React.useEffect(() => {
    if (!orderId || !access) return;

    const es = new EventSource(
      `/api/qr-orders/stream?orderId=${encodeURIComponent(orderId)}&access=${encodeURIComponent(
        access
      )}`
    );

    es.onopen = () => setDisconnected(false);

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload?.order) {
          const updated: QrOrder = payload.order;
          setOrder(updated);
          if (
            lastStatusRef.current &&
            lastStatusRef.current !== updated.status &&
            STATUS_NOTIFICATIONS[updated.status]
          ) {
            setNotification(STATUS_NOTIFICATIONS[updated.status] || null);
          }
          lastStatusRef.current = updated.status;
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };

    es.onerror = () => {
      setDisconnected(true);
    };

    return () => es.close();
  }, [orderId, access]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0704] text-[#f7d996]">
        Loading live order tracker...
      </div>
    );
  }

  if (!orderId || !access) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0704] px-6 text-center text-[#fcf7ee]">
        <Utensils className="mb-4 h-10 w-10 text-[#e5a93b]" />
        <h1 className="font-editorial text-3xl text-[#f7d996]">Track Your Order</h1>
        <p className="mt-2 max-w-md text-xs text-white/65">
          Enter your Order ID and Access Token (or click &ldquo;Track Live Order&rdquo; after placing a QR table order).
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!lookupOrderId.trim() || !lookupAccess.trim()) return;
            window.location.href = `/track?orderId=${encodeURIComponent(
              lookupOrderId.trim()
            )}&access=${encodeURIComponent(lookupAccess.trim())}`;
          }}
          className="mt-6 w-full max-w-sm space-y-3"
        >
          <input
            type="text"
            value={lookupOrderId}
            onChange={(e) => setLookupOrderId(e.target.value)}
            placeholder="Order ID (e.g. ORD-ABC123)"
            required
            className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
          />
          <input
            type="text"
            value={lookupAccess}
            onChange={(e) => setLookupAccess(e.target.value)}
            placeholder="Access Token"
            required
            className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
          />
          <button
            type="submit"
            className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2.5 text-xs font-bold tracking-wider text-[#180e04] uppercase"
          >
            Track Order
          </button>
        </form>
        <Link
          href="/"
          className="mt-5 text-xs text-white/60 underline hover:text-[#f7d996]"
        >
          Return to Rotonda Home
        </Link>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0704] px-6 text-center text-[#fcf7ee]">
        <AlertTriangle className="mb-4 h-12 w-12 text-[#e5a93b]" />
        <h1 className="font-editorial text-3xl text-[#f7d996]">Order Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-white/70">{error}</p>
        <Link
          href="/"
          className="mt-6 rounded-full border border-[#e2bc73]/50 px-6 py-2.5 text-xs font-semibold tracking-wider text-[#f7d996] uppercase"
        >
          Return to Rotonda
        </Link>
      </div>
    );
  }

  const currentIdx = TIMELINE.findIndex((t) => t.status === order.status);

  return (
    <div className="min-h-screen bg-[#0b0704] px-4 py-8 text-[#fcf7ee] sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2bc73]/25 pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
              {RESTAURANT_INFO.name} · Live Tracking
            </p>
            <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
              Order {order.id}
            </h1>
            <p className="mt-1 text-xs text-white/60">
              Table {order.tableId} ({order.tableName}) · Placed{" "}
              {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {disconnected && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs text-amber-200">
                <WifiOff className="h-3.5 w-3.5" /> Reconnecting...
              </span>
            )}
            <Link
              href={`/order?token=${encodeURIComponent(order.token)}`}
              className="rounded-full border border-[#e2bc73]/45 px-4 py-2 text-xs font-semibold text-[#f7d996] uppercase"
            >
              Back to Menu
            </Link>
          </div>
        </div>

        {/* Live Notification Banner */}
        {notification && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e2bc73]/45 bg-[#e5a93b]/15 px-4 py-3 text-sm text-[#f7d996]">
            <span className="flex items-center gap-2">
              <Bell className="h-4 w-4 shrink-0" />
              {notification}
            </span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="cursor-pointer text-xs text-white/70 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Cancelled Banner or 5-Stage Timeline */}
        {order.status === "CANCELLED" ? (
          <div className="rounded-2xl border border-red-400/40 bg-red-950/35 p-6 text-center">
            <XCircle className="mx-auto mb-3 h-10 w-10 text-red-300" />
            <h2 className="font-editorial text-2xl text-red-200">Order Cancelled</h2>
            <p className="mt-1 text-xs text-red-200/80">
              This order was cancelled. Please speak with your server or place a new order.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ChefHat className="h-5 w-5 text-[#f7d996]" />
                <h2 className="font-editorial text-2xl text-[#f7e5bc]">
                  Live Order Progress
                </h2>
              </div>
              {order.estimatedPrepMinutes && order.status !== "SERVED" && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2bc73]/35 bg-black/40 px-3.5 py-1 text-xs text-[#f0d192]">
                  <Clock className="h-3.5 w-3.5" />
                  Est. Prep Time: ~{order.estimatedPrepMinutes} mins (estimate)
                </span>
              )}
            </div>

            <div className="space-y-3">
              {TIMELINE.map((step, idx) => {
                const isDone = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                const historyEntry = order.statusHistory?.find(
                  (h) => h.status === step.status
                );
                return (
                  <div
                    key={step.status}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 transition ${
                      isCurrent
                        ? "border-[#f7d996] bg-[#e5a93b]/15"
                        : isDone
                        ? "border-emerald-400/30 bg-emerald-950/20"
                        : "border-white/10 bg-black/30 opacity-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 ${
                          isDone ? "text-[#f7d996]" : "text-white/30"
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#fcf7ee]">
                          {step.label}
                        </p>
                        <p className="text-xs text-white/65">{step.desc}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-white/60">
                      {historyEntry
                        ? new Date(historyEntry.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Pending"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Order Details */}
        <div className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-6">
          <h3 className="font-editorial text-xl text-[#f7e5bc]">Order Summary</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {order.items.map((item) => (
              <li key={item.dishId} className="flex justify-between text-white/85">
                <span>
                  {item.quantity}× {item.name}
                </span>
                <span className="text-[#f7d996]">
                  ${(item.price * item.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-white/10 pt-3 text-base font-semibold text-[#f7d996]">
            <span>Total Paid / Due</span>
            <span>${order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* My Orders for This Table */}
        {tableOrders.length > 1 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
            <div className="mb-3 flex items-center gap-2">
              <Utensils className="h-4 w-4 text-[#f7d996]" />
              <h3 className="font-editorial text-xl text-[#f7e5bc]">
                My Table Orders
              </h3>
            </div>
            <div className="space-y-2">
              {tableOrders.map((o) => (
                <Link
                  key={o.id}
                  href={`/track?orderId=${encodeURIComponent(o.id)}&access=${encodeURIComponent(
                    o.orderAccessToken || o.token
                  )}`}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs hover:border-[#e2bc73]/50"
                >
                  <span className="font-mono text-[#f7d996]">{o.id}</span>
                  <span className="text-white/75">{o.status}</span>
                  <span className="text-white/90">${o.total.toFixed(2)}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b0704] text-[#f7d996]">
          Loading order tracker...
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
