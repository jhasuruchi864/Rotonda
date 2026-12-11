"use client";

import React from "react";
import Link from "next/link";
import {
  BarChart3,
  Lock,
  TrendingUp,
  ShoppingBag,
  Users,
  Calendar,
  Star,
  ArrowLeft,
} from "lucide-react";

interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    pendingOrders: number;
    averageOrderValue: number;
    totalReservations: number;
    activeCustomers: number;
    returningCustomers: number;
    estimatedProfit: number;
    avgRating: number;
    totalReviews: number;
  };
  revenueSeries: { date: string; revenue: number }[];
  topDishes: { name: string; quantity: number; revenue: number }[];
  inventorySummary: {
    wastageLoss: number;
    purchaseCost: number;
  };
}

export default function AdminAnalyticsPage() {
  const [passcode, setPasscode] = React.useState("");
  const [authorized, setAuthorized] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const [range, setRange] = React.useState<"daily" | "weekly" | "monthly" | "yearly" | "custom">("monthly");
  const [customStart, setCustomStart] = React.useState("");
  const [customEnd, setCustomEnd] = React.useState("");
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(false);

  const fetchAnalytics = React.useCallback(
    async (code: string) => {
      setLoading(true);
      setAuthError(null);
      try {
        const params = new URLSearchParams({ range });
        if (range === "custom" && customStart && customEnd) {
          params.set("start", customStart);
          params.set("end", customEnd);
        }
        const res = await fetch(`/api/admin/analytics?${params.toString()}`, {
          headers: { "x-admin-passcode": code },
        });
        const json = await res.json();
        if (!res.ok) {
          setAuthorized(false);
          throw new Error(json?.error || "Unauthorized");
        }
        setAuthorized(true);
        setData(json);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Access denied.");
      } finally {
        setLoading(false);
      }
    },
    [range, customStart, customEnd]
  );

  React.useEffect(() => {
    if (authorized && passcode) {
      fetchAnalytics(passcode);
    }
  }, [authorized, passcode, fetchAnalytics]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0704] px-6 text-center text-[#fcf7ee]">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#e2bc73]/45 bg-[#e5a93b]/15 text-[#f7d996]">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="font-editorial text-3xl text-[#f7d996]">
          Rotonda Admin Analytics
        </h1>
        <p className="mt-2 max-w-sm text-xs text-white/65">
          Enter your admin passcode to access business intelligence &amp; financial metrics.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchAnalytics(passcode);
          }}
          className="mt-6 w-full max-w-xs space-y-3"
        >
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Admin Passcode (default: ROTONDA-ADMIN)"
            required
            className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
          />
          {authError && <p className="text-xs text-red-300">{authError}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2.5 text-xs font-bold tracking-wider text-[#180e04] uppercase"
          >
            {loading ? "Verifying..." : "Unlock Analytics"}
          </button>
        </form>
        <Link href="/" className="mt-5 text-xs text-white/55 underline">
          Return to Rotonda
        </Link>
      </div>
    );
  }

  const maxRev = Math.max(1, ...(data?.revenueSeries.map((d) => d.revenue) || [1]));

  return (
    <div className="min-h-screen bg-[#0b0704] px-4 py-8 text-[#fcf7ee] sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2bc73]/25 pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
              Business Intelligence
            </p>
            <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
              Rotonda Executive Analytics
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["daily", "weekly", "monthly", "yearly", "custom"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase ${
                  range === r
                    ? "bg-gradient-to-r from-[#f7d996] to-[#e5a93b] text-[#180e04]"
                    : "border border-white/15 bg-black/40 text-white/75"
                }`}
              >
                {r}
              </button>
            ))}
            <Link
              href="/kitchen"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 text-xs text-white/80"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kitchen / Admin
            </Link>
          </div>
        </div>

        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-[#fcf7ee]"
            />
            <span className="text-white/50">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-[#fcf7ee]"
            />
            <button
              type="button"
              onClick={() => fetchAnalytics(passcode)}
              className="cursor-pointer rounded-full bg-[#e5a93b] px-4 py-1.5 font-bold text-[#180e04] uppercase"
            >
              Apply
            </button>
          </div>
        )}

        {data && (
          <>
            {/* KPI Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Revenue", value: `$${data.kpis.totalRevenue.toFixed(2)}`, icon: TrendingUp },
                { label: "Estimated Profit", value: `$${data.kpis.estimatedProfit.toFixed(2)}`, icon: BarChart3 },
                { label: "Total Orders", value: `${data.kpis.totalOrders} (${data.kpis.completedOrders} served)`, icon: ShoppingBag },
                { label: "Avg Order Value", value: `$${data.kpis.averageOrderValue.toFixed(2)}`, icon: TrendingUp },
                { label: "Reservations", value: data.kpis.totalReservations, icon: Calendar },
                { label: "Active / Returning", value: `${data.kpis.activeCustomers} / ${data.kpis.returningCustomers}`, icon: Users },
                { label: "Cancelled Orders", value: data.kpis.cancelledOrders, icon: ShoppingBag },
                { label: "Guest Rating", value: `${data.kpis.avgRating} ★ (${data.kpis.totalReviews})`, icon: Star },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5"
                  >
                    <div className="flex items-center justify-between text-xs text-white/60">
                      <span>{kpi.label}</span>
                      <Icon className="h-4 w-4 text-[#e5a93b]" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-[#f7d996]">{kpi.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Revenue Chart + Top Dishes */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-6 lg:col-span-7">
                <h2 className="font-editorial text-2xl text-[#f7e5bc]">
                  Revenue Trend
                </h2>
                {data.revenueSeries.length === 0 ? (
                  <p className="py-12 text-center text-xs text-white/55">
                    No revenue recorded in this period yet.
                  </p>
                ) : (
                  <div className="mt-6 flex h-56 items-end gap-3 overflow-x-auto pb-2">
                    {data.revenueSeries.map((pt) => {
                      const pct = Math.max(8, Math.round((pt.revenue / maxRev) * 100));
                      return (
                        <div key={pt.date} className="flex min-w-[44px] flex-1 flex-col items-center gap-2">
                          <span className="text-[10px] text-[#f7d996]">
                            ${pt.revenue.toFixed(0)}
                          </span>
                          <div
                            className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-[#b8893c] to-[#f7d996]"
                            style={{ height: `${pct}%` }}
                          />
                          <span className="text-[10px] text-white/55">{pt.date.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 lg:col-span-5">
                <h2 className="font-editorial text-2xl text-[#f7e5bc]">
                  Top Performing Dishes
                </h2>
                <div className="mt-4 space-y-2.5 text-xs">
                  {data.topDishes.length === 0 ? (
                    <p className="text-white/55">No dish sales in this period yet.</p>
                  ) : (
                    data.topDishes.map((d) => (
                      <div
                        key={d.name}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-[#fcf7ee]">{d.name}</p>
                          <p className="text-white/55">{d.quantity} sold</p>
                        </div>
                        <span className="font-bold text-[#f7d996]">
                          ${d.revenue.toFixed(2)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
