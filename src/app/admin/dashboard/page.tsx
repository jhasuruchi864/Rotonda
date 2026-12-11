"use client";

import React from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import {
  TrendingUp,
  ShoppingBag,
  Calendar,
  Users,
  AlertTriangle,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState({
    totalRevenue: 0,
    totalOrders: 0,
    activeOrders: 0,
    totalReservations: 0,
    registeredCustomers: 0,
    lowStockAlerts: 0,
  });
  const [recentOrders, setRecentOrders] = React.useState<any[]>([]);
  const [recentReservations, setRecentReservations] = React.useState<any[]>([]);

  React.useEffect(() => {
    Promise.all([
      fetch("/api/qr-orders?admin=1").then((r) => r.json()),
      fetch("/api/reservations?admin=1").then((r) => r.json()),
      fetch("/api/loyalty?admin=1").then((r) => r.json()),
      fetch("/api/inventory").then((r) => r.json()),
    ])
      .then(([ordersData, resData, loyaltyData, invData]) => {
        setStats({
          totalRevenue: ordersData?.stats?.totalSales ?? 0,
          totalOrders: ordersData?.stats?.totalOrders ?? 0,
          activeOrders: ordersData?.stats?.activeOrders ?? 0,
          totalReservations: resData?.stats?.total ?? 0,
          registeredCustomers: Array.isArray(loyaltyData?.members)
            ? loyaltyData.members.length
            : 0,
          lowStockAlerts:
            (invData?.summary?.lowStockCount ?? 0) +
            (invData?.summary?.outOfStockCount ?? 0),
        });
        setRecentOrders((ordersData?.orders || []).slice(0, 5));
        setRecentReservations((resData?.reservations || []).slice(0, 5));
      })
      .catch(() => {});
  }, []);

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-8">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
            Executive Overview
          </p>
          <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
            Centralized Operations Dashboard
          </h1>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: "Total Revenue", value: `$${stats.totalRevenue.toFixed(2)}`, icon: TrendingUp },
            { label: "Total Orders", value: `${stats.totalOrders} (${stats.activeOrders} active)`, icon: ShoppingBag },
            { label: "Total Reservations", value: stats.totalReservations, icon: Calendar },
            { label: "Registered Customers", value: stats.registeredCustomers, icon: Users },
            { label: "Low / Out-of-Stock Alerts", value: stats.lowStockAlerts, icon: AlertTriangle },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5"
              >
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>{card.label}</span>
                  <Icon className="h-4 w-4 text-[#e5a93b]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#f7d996]">{card.value}</p>
              </div>
            );
          })}
        </div>

        {/* Recent Orders & Reservations */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl text-[#f7e5bc]">Recent Orders</h2>
              <Link href="/kitchen" className="text-xs text-[#f7d996] underline">
                Open KDS
              </Link>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {recentOrders.length === 0 ? (
                <p className="text-white/55">No orders placed yet.</p>
              ) : (
                recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-mono font-semibold text-[#f7d996]">
                        {o.id} · Table {o.tableId}
                      </p>
                      <p className="text-white/60">{o.status}</p>
                    </div>
                    <span className="font-semibold">${Number(o.total).toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl text-[#f7e5bc]">Recent Reservations</h2>
              <Link href="/#reservation" className="text-xs text-[#f7d996] underline">
                Manage
              </Link>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {recentReservations.length === 0 ? (
                <p className="text-white/55">No reservations yet.</p>
              ) : (
                recentReservations.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#fcf7ee]">
                        {r.guestName} · {r.tableName}
                      </p>
                      <p className="text-white/60">
                        {r.date} at {r.time}
                      </p>
                    </div>
                    <span className="text-[#f7d996]">{r.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
