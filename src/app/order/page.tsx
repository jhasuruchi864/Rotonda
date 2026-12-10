"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Clock,
  Utensils,
  AlertTriangle,
} from "lucide-react";
import { DISHES, Dish, RESTAURANT_INFO } from "@/data/dishes";
import type { OrderStatus, QrOrder, TableQR } from "@/lib/qr-orders-db";

const VEGETARIAN_IDS = new Set<Dish["id"]>(["pasta", "dessert"]);

const STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "RECEIVED", label: "Order Received" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY", label: "Ready" },
  { status: "SERVED", label: "Served" },
];

function QrOrderContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [table, setTable] = React.useState<TableQR | null>(null);
  const [availability, setAvailability] = React.useState<Record<string, boolean>>({});
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>("all");
  const [dietFilter, setDietFilter] = React.useState<"all" | "veg" | "non-veg">("all");

  const [cart, setCart] = React.useState<{ dish: Dish; quantity: number }[]>([]);
  const [instructions, setInstructions] = React.useState("");
  const [memberEmail, setMemberEmail] = React.useState("");
  const [couponCode, setCouponCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [orderError, setOrderError] = React.useState<string | null>(null);
  const [activeOrder, setActiveOrder] = React.useState<QrOrder | null>(null);

  React.useEffect(() => {
    if (!token) {
      setAuthError("No table QR token provided. Please scan a valid table QR code.");
      setLoading(false);
      return;
    }

    fetch(`/api/qr-orders/tables?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Invalid QR code.");
        setTable(data.table);
        setAvailability(data.menuAvailability || {});
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : "Invalid QR code.");
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Poll active order status every 4 seconds
  React.useEffect(() => {
    if (!activeOrder || !token || activeOrder.status === "SERVED") return;
    const timer = window.setInterval(async () => {
      const res = await fetch(
        `/api/qr-orders?orderId=${encodeURIComponent(activeOrder.id)}&token=${encodeURIComponent(
          token
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.order) setActiveOrder(data.order);
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeOrder, token]);

  const addToCart = (dish: Dish) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.dish.id === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.dish.id === dish.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const updateQty = (dishId: Dish["id"], delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.dish.id === dishId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce((sum, i) => sum + i.dish.price * i.quantity, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const handlePlaceOrder = async () => {
    if (!token || cart.length === 0 || submitting) return;
    setOrderError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/qr-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          instructions,
          memberEmail: memberEmail.trim() || undefined,
          couponCode: couponCode.trim() || undefined,
          items: cart.map((i) => ({ dishId: i.dish.id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to place order.");
      setActiveOrder(data.order);
      setCart([]);
      setInstructions("");
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : "Order failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDishes = DISHES.filter((d) => {
    const matchesCat = category === "all" || d.id === category;
    const isVeg = VEGETARIAN_IDS.has(d.id);
    const matchesDiet =
      dietFilter === "all" ||
      (dietFilter === "veg" && isVeg) ||
      (dietFilter === "non-veg" && !isVeg);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.shortDescription.toLowerCase().includes(q);
    return matchesCat && matchesDiet && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0704] text-[#f7d996]">
        Validating table QR code...
      </div>
    );
  }

  if (authError || !table) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0704] px-6 text-center text-[#fcf7ee]">
        <AlertTriangle className="mb-4 h-12 w-12 text-[#e5a93b]" />
        <h1 className="font-editorial text-3xl text-[#f7d996]">Invalid Table QR Code</h1>
        <p className="mt-2 max-w-md text-sm text-white/70">{authError}</p>
        <Link
          href="/"
          className="mt-6 rounded-full border border-[#e2bc73]/50 px-6 py-2.5 text-xs font-semibold tracking-wider text-[#f7d996] uppercase"
        >
          Return to Rotonda Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0704] text-[#fcf7ee]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e2bc73]/25 bg-[#0b0704]/95 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div>
            <p className="font-editorial text-xl font-semibold tracking-[0.18em] text-[#f7d996]">
              {RESTAURANT_INFO.name}
            </p>
            <p className="text-xs text-white/60">Smart Table Ordering</p>
          </div>
          <div className="rounded-full border border-[#e2bc73]/50 bg-[#e5a93b]/15 px-4 py-1.5 text-xs font-semibold text-[#f7d996]">
            Table {table.tableId} · {table.tableName}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-8 lg:grid-cols-12">
        {/* Active Order Tracker */}
        {activeOrder && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/20 p-5 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-semibold text-[#f7d996]">
                  Order {activeOrder.id} · Table {activeOrder.tableId}
                </span>
                <h2 className="font-editorial mt-1 text-2xl text-[#fcf7ee]">
                  Live Kitchen Status: {activeOrder.status}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-[#f7d996]">
                  Total: ${activeOrder.total.toFixed(2)}
                </span>
                <Link
                  href={`/track?orderId=${encodeURIComponent(
                    activeOrder.id
                  )}&access=${encodeURIComponent(
                    activeOrder.orderAccessToken || activeOrder.token
                  )}`}
                  className="rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-4 py-1.5 text-xs font-bold text-[#180e04] uppercase"
                >
                  Track Live Order →
                </Link>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {STATUS_STEPS.map((step, idx) => {
                const currentIdx = STATUS_STEPS.findIndex(
                  (s) => s.status === activeOrder.status
                );
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step.status}
                    className={`rounded-xl border px-2 py-2 text-center text-[11px] font-medium ${
                      done
                        ? "border-[#e5a93b] bg-[#e5a93b]/20 text-[#f7d996]"
                        : "border-white/10 bg-black/30 text-white/40"
                    }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Left: Digital Menu */}
        <div className="space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pr-4 pl-10 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5">
              {(["all", "veg", "non-veg"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDietFilter(d)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${
                    dietFilter === d
                      ? "border-[#f7d996] bg-[#e5a93b]/20 text-[#f7d996]"
                      : "border-white/15 bg-black/40 text-white/65"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold uppercase ${
                category === "all"
                  ? "bg-[#e5a93b] text-[#180e04]"
                  : "border border-white/15 text-white/70"
              }`}
            >
              All
            </button>
            {DISHES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setCategory(d.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold uppercase ${
                  category === d.id
                    ? "bg-[#e5a93b] text-[#180e04]"
                    : "border border-white/15 text-white/70"
                }`}
              >
                {d.id}
              </button>
            ))}
          </div>

          {/* Dish Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredDishes.map((dish) => {
              const isAvailable = availability[dish.id] !== false;
              const isVeg = VEGETARIAN_IDS.has(dish.id);
              return (
                <div
                  key={dish.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-4"
                >
                  <div className="flex gap-3">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-black/40">
                      <Image
                        src={dish.image}
                        alt={dish.name}
                        fill
                        sizes="80px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            isVeg ? "bg-emerald-400" : "bg-red-400"
                          }`}
                          title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
                        />
                        <h3 className="truncate text-sm font-semibold text-[#fcf7ee]">
                          {dish.name}
                        </h3>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-white/65">
                        {dish.shortDescription}
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-[#f7d996]">
                        ${dish.price.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => addToCart(dish)}
                    className="mt-4 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 text-xs font-bold tracking-wider text-[#180e04] uppercase disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isAvailable ? "Add to Table Order" : "Currently Unavailable"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Smart Cart */}
        <aside className="h-fit rounded-2xl border border-[#e2bc73]/30 bg-black/60 p-5 lg:sticky lg:top-20 lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <ShoppingBag className="h-5 w-5 text-[#f7d996]" />
            <h2 className="font-editorial text-xl text-[#f7e5bc]">Table Cart</h2>
          </div>

          {cart.length === 0 ? (
            <p className="py-8 text-center text-xs text-white/55">
              Select dishes from the menu to start your table order.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.dish.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#fcf7ee]">
                      {item.dish.name}
                    </p>
                    <p className="text-[#f7d996]">
                      ${(item.dish.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.dish.id, -1)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/20"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.dish.id, 1)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/20"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQty(item.dish.id, -item.quantity)}
                      className="ml-1 cursor-pointer text-red-300/80 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Special cooking instructions..."
                className="w-full rounded-xl border border-white/15 bg-black/50 p-2.5 text-xs text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
              />

              <div className="space-y-2 rounded-xl border border-[#e2bc73]/20 bg-black/35 p-2.5">
                <p className="text-[11px] font-semibold text-[#f0d192]">
                  Royal Membership (Earn Points &amp; Apply Coupon)
                </p>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="Member email (optional)"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
                />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Reward coupon code (e.g. ROY-XXXXX)"
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
                />
              </div>

              <div className="space-y-1 border-t border-white/10 pt-3 text-xs">
                <div className="flex justify-between text-white/70">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>Tax (8%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#f7d996]">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              {orderError && (
                <p className="rounded-lg border border-red-400/30 bg-red-950/40 p-2 text-xs text-red-200">
                  {orderError}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2.5 text-xs font-bold tracking-wider text-[#180e04] uppercase disabled:opacity-50"
              >
                {submitting ? "Placing Order..." : "Place Table Order"}
              </button>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}

export default function QrOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b0704] text-[#f7d996]">
          Loading Rotonda Smart Menu...
        </div>
      }
    >
      <QrOrderContent />
    </Suspense>
  );
}
