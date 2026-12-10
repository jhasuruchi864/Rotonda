"use client";

import React from "react";
import Link from "next/link";
import {
  QrCode,
  ChefHat,
  BarChart3,
  RefreshCw,
  Printer,
  ExternalLink,
  Power,
} from "lucide-react";
import { DISHES } from "@/data/dishes";
import type { OrderStatus, QrOrder, TableQR } from "@/lib/qr-orders-db";
import type { RestaurantTable } from "@/lib/reservations-db";

interface AdminStats {
  totalOrders: number;
  totalSales: number;
  activeOrders: number;
  popularDishes: { name: string; count: number }[];
}

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  RECEIVED: { next: "CONFIRMED", label: "Accept Order" },
  CONFIRMED: { next: "PREPARING", label: "Start Preparing" },
  PREPARING: { next: "READY", label: "Mark Ready" },
  READY: { next: "SERVED", label: "Mark Served" },
};

export default function KitchenAndQrAdminPage() {
  const [tab, setTab] = React.useState<"kds" | "qr" | "analytics">("kds");
  const [orders, setOrders] = React.useState<QrOrder[]>([]);
  const [stats, setStats] = React.useState<AdminStats | null>(null);
  const [tableQRs, setTableQRs] = React.useState<TableQR[]>([]);
  const [allTables, setAllTables] = React.useState<RestaurantTable[]>([]);
  const [availability, setAvailability] = React.useState<Record<string, boolean>>({});
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const loadAll = React.useCallback(async () => {
    const [ordersRes, tablesRes] = await Promise.all([
      fetch("/api/qr-orders?admin=1"),
      fetch("/api/qr-orders/tables"),
    ]);
    if (ordersRes.ok) {
      const d = await ordersRes.json();
      setOrders(d.orders || []);
      setStats(d.stats || null);
    }
    if (tablesRes.ok) {
      const t = await tablesRes.json();
      setTableQRs(t.tableQRs || []);
      setAllTables(t.allTables || []);
      setAvailability(t.menuAvailability || {});
    }
  }, []);

  React.useEffect(() => {
    loadAll();
    const timer = window.setInterval(loadAll, 5000);
    return () => window.clearInterval(timer);
  }, [loadAll]);

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    const res = await fetch(`/api/qr-orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) loadAll();
  };

  const generateQr = async (tableId: string) => {
    const res = await fetch("/api/qr-orders/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId }),
    });
    if (res.ok) loadAll();
  };

  const toggleQrActive = async (tableId: string, active: boolean) => {
    const res = await fetch("/api/qr-orders/tables", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tableId, active }),
    });
    if (res.ok) loadAll();
  };

  const toggleDishAvailability = async (dishId: string, available: boolean) => {
    const res = await fetch("/api/qr-orders/tables", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishId, available }),
    });
    if (res.ok) loadAll();
  };

  return (
    <div className="min-h-screen bg-[#0b0704] px-4 py-8 text-[#fcf7ee] sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#e2bc73]/25 pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
              Rotonda Operations
            </p>
            <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
              Kitchen Display &amp; Smart QR Manager
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "kds", label: "Kitchen Display", icon: ChefHat },
              { id: "qr", label: "Table QR Codes", icon: QrCode },
              { id: "analytics", label: "Sales & Menu", icon: BarChart3 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as "kds" | "qr" | "analytics")}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase ${
                    tab === item.id
                      ? "bg-gradient-to-r from-[#f7d996] to-[#e5a93b] text-[#180e04]"
                      : "border border-white/15 bg-black/40 text-white/75 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e2bc73]/40 px-3.5 py-2 text-xs text-[#f7d996]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <Link
              href="/"
              className="rounded-full border border-white/20 px-4 py-2 text-xs text-white/75 hover:text-white"
            >
              Back to Site
            </Link>
          </div>
        </div>

        {/* TAB 1: KDS */}
        {tab === "kds" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orders.length === 0 ? (
              <p className="col-span-full py-12 text-center text-sm text-white/60">
                No QR table orders yet. Generate a QR code in the Table QR Codes tab and place a test order!
              </p>
            ) : (
              orders.map((order) => {
                const action = NEXT_STATUS[order.status];
                return (
                  <div
                    key={order.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <span className="font-mono text-xs font-semibold text-[#f7d996]">
                            {order.id}
                          </span>
                          <h3 className="text-base font-semibold text-[#fcf7ee]">
                            Table {order.tableId} · {order.tableName}
                          </h3>
                        </div>
                        <span className="rounded-full border border-[#e2bc73]/40 bg-[#e5a93b]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#f7d996]">
                          {order.status}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-1.5 text-xs text-white/85">
                        {order.items.map((item) => (
                          <li key={item.dishId} className="flex justify-between">
                            <span>
                              {item.quantity}× {item.name}
                            </span>
                            <span className="text-[#f7d996]">
                              ${(item.price * item.quantity).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.instructions && (
                        <p className="mt-3 rounded-lg border border-amber-400/25 bg-amber-500/10 p-2 text-[11px] text-amber-200">
                          Note: {order.instructions}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <span className="text-sm font-semibold text-[#f7d996]">
                        ${order.total.toFixed(2)}
                      </span>
                      <div className="flex items-center gap-2">
                        {order.status !== "SERVED" && order.status !== "CANCELLED" && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, "CANCELLED")}
                            className="cursor-pointer rounded-full border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-200 uppercase"
                          >
                            Cancel
                          </button>
                        )}
                        {action && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, action.next)}
                            className="cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-4 py-1.5 text-xs font-bold text-[#180e04] uppercase"
                          >
                            {action.label}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: TABLE QR CODES */}
        {tab === "qr" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {allTables.map((t) => {
              const qr = tableQRs.find((q) => q.tableId === t.id);
              const scanUrl = qr && origin ? `${origin}/order?token=${qr.token}` : "";
              const qrImgUrl = scanUrl
                ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                    scanUrl
                  )}`
                : "";

              return (
                <div
                  key={t.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-5 text-center"
                >
                  <div>
                    <h3 className="font-editorial text-xl text-[#f7d996]">
                      {t.id} · {t.name}
                    </h3>
                    <p className="text-xs text-white/60">
                      {t.capacity} Guests · {t.zone}
                    </p>

                    {qr ? (
                      <div className="mt-4 flex flex-col items-center">
                        <div className="rounded-xl bg-white p-2">
                          <img
                            src={qrImgUrl}
                            alt={`QR Code for ${t.name}`}
                            className="h-36 w-36"
                          />
                        </div>
                        <span
                          className={`mt-2 text-[11px] font-semibold uppercase ${
                            qr.active ? "text-emerald-300" : "text-red-300"
                          }`}
                        >
                          {qr.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    ) : (
                      <p className="my-10 text-xs text-white/45">No QR generated yet</p>
                    )}
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => generateQr(t.id)}
                      className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 text-xs font-bold text-[#180e04] uppercase"
                    >
                      {qr ? "Regenerate QR" : "Generate QR"}
                    </button>

                    {qr && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => toggleQrActive(t.id, !qr.active)}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-white/20 py-1.5 text-[11px] text-white/80"
                        >
                          <Power className="h-3 w-3" />
                          {qr.active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-white/20 py-1.5 text-[11px] text-white/80"
                        >
                          <Printer className="h-3 w-3" />
                          Print
                        </button>
                        <Link
                          href={`/order?token=${qr.token}`}
                          target="_blank"
                          className="flex flex-1 items-center justify-center gap-1 rounded-full border border-[#e2bc73]/40 py-1.5 text-[11px] text-[#f7d996]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: SALES & MENU AVAILABILITY */}
        {tab === "analytics" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-5">
                <h3 className="font-editorial text-xl text-[#f7e5bc]">QR Order Sales</h3>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                    <p className="text-[11px] text-white/60">Orders</p>
                    <p className="mt-1 text-xl font-semibold text-[#f7d996]">
                      {stats?.totalOrders ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                    <p className="text-[11px] text-white/60">Active</p>
                    <p className="mt-1 text-xl font-semibold text-emerald-300">
                      {stats?.activeOrders ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                    <p className="text-[11px] text-white/60">Sales</p>
                    <p className="mt-1 text-xl font-semibold text-[#f7d996]">
                      ${(stats?.totalSales ?? 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-5">
                <h3 className="font-editorial text-xl text-[#f7e5bc]">Popular Dishes</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {(stats?.popularDishes || []).length === 0 ? (
                    <li className="text-white/55">No orders placed yet.</li>
                  ) : (
                    stats?.popularDishes.map((d) => (
                      <li key={d.name} className="flex justify-between text-white/85">
                        <span>{d.name}</span>
                        <span className="font-semibold text-[#f7d996]">{d.count} sold</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-[#e2bc73]/30 bg-white/[0.03] p-5 lg:col-span-7">
              <h3 className="font-editorial text-xl text-[#f7e5bc]">
                Menu Item Availability
              </h3>
              <div className="mt-4 space-y-2.5">
                {DISHES.map((dish) => {
                  const isAvail = availability[dish.id] !== false;
                  return (
                    <div
                      key={dish.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#fcf7ee]">{dish.name}</p>
                        <p className="text-xs text-[#f7d996]">${dish.price.toFixed(2)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleDishAvailability(dish.id, !isAvail)}
                        className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ${
                          isAvail
                            ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                            : "bg-red-500/20 text-red-200 border border-red-400/40"
                        }`}
                      >
                        {isAvail ? "Available" : "Unavailable"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
