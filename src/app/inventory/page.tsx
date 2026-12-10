"use client";

import React from "react";
import Link from "next/link";
import {
  Package,
  AlertTriangle,
  Truck,
  Trash2,
  Download,
  ArrowLeft,
  CheckCircle2,
  UtensilsCrossed,
} from "lucide-react";
import { DISHES } from "@/data/dishes";
import type {
  Ingredient,
  InventoryAlert,
  InventoryUnit,
  PurchaseOrder,
  Recipe,
  StockTransaction,
  Supplier,
  WastageRecord,
} from "@/lib/inventory-db";

interface InventoryResponse {
  ingredients: Ingredient[];
  recipes: Recipe[];
  transactions: StockTransaction[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  wastage: WastageRecord[];
  alerts: InventoryAlert[];
  summary: {
    totalIngredients: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    expiringSoonCount: number;
  };
  dishAvailability: {
    dishId: string;
    name: string;
    canPrepare: boolean;
    missing: string[];
  }[];
}

export default function InventoryPage() {
  const [tab, setTab] = React.useState<"overview" | "ingredients" | "recipes" | "suppliers" | "wastage">("overview");
  const [data, setData] = React.useState<InventoryResponse | null>(null);
  const [search, setSearch] = React.useState("");

  // Add ingredient state
  const [ingName, setIngName] = React.useState("");
  const [ingCat, setIngCat] = React.useState("Produce");
  const [ingUnit, setIngUnit] = React.useState<InventoryUnit>("kg");
  const [ingStock, setIngStock] = React.useState("10");
  const [ingMin, setIngMin] = React.useState("3");
  const [ingPrice, setIngPrice] = React.useState("4.50");
  const [ingExpiry, setIngExpiry] = React.useState("");
  const [ingLoc, setIngLoc] = React.useState("Cold Storage");

  // Add supplier state
  const [supName, setSupName] = React.useState("");
  const [supContact, setSupContact] = React.useState("");
  const [supPhone, setSupPhone] = React.useState("");

  // PO state
  const [poSupId, setPoSupId] = React.useState("");
  const [poIngId, setPoIngId] = React.useState("");
  const [poQty, setPoQty] = React.useState("10");

  // Wastage state
  const [wstIngId, setWstIngId] = React.useState("");
  const [wstQty, setWstQty] = React.useState("1");
  const [wstReason, setWstReason] = React.useState("Spoilage");

  // Recipe state
  const [recDishId, setRecDishId] = React.useState(DISHES[0].id);
  const [recIngId, setRecIngId] = React.useState("");
  const [recQty, setRecQty] = React.useState("0.2");

  const load = React.useCallback(async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const postAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) load();
  };

  const patchAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) load();
  };

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["ID", "Name", "Category", "Stock", "Unit", "MinStock", "Price", "Expiry", "Location"],
      ...data.ingredients.map((i) => [
        i.id,
        i.name,
        i.category,
        String(i.currentStock),
        i.unit,
        String(i.minStock),
        String(i.purchasePrice),
        i.expiryDate || "",
        i.storageLocation,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rotonda-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredIngredients = (data?.ingredients || []).filter((i) =>
    i.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const unresolvedAlerts = (data?.alerts || []).filter((a) => !a.resolved);

  return (
    <div className="min-h-screen bg-[#0b0704] px-4 py-8 text-[#fcf7ee] sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2bc73]/25 pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
              Rotonda Operations
            </p>
            <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
              Smart Inventory &amp; Stock Management
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e2bc73]/45 px-4 py-2 text-xs font-semibold text-[#f7d996] uppercase"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs text-white/80"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "overview", label: "Overview & Alerts" },
              { id: "ingredients", label: "Ingredients" },
              { id: "recipes", label: "Recipes & Menu" },
              { id: "suppliers", label: "Suppliers & POs" },
              { id: "wastage", label: "Wastage & Logs" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase ${
                tab === t.id
                  ? "bg-gradient-to-r from-[#f7d996] to-[#e5a93b] text-[#180e04]"
                  : "border border-white/15 bg-black/40 text-white/75"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && data && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Total Ingredients", value: data.summary.totalIngredients },
                { label: "Stock Value", value: `$${data.summary.totalValue.toFixed(2)}` },
                { label: "Low Stock", value: data.summary.lowStockCount },
                { label: "Out of Stock", value: data.summary.outOfStockCount },
                { label: "Expiring Soon", value: data.summary.expiringSoonCount },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-4"
                >
                  <p className="text-xs text-white/60">{card.label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#f7d996]">{card.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Alerts */}
              <div className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-300" />
                  <h2 className="font-editorial text-xl text-[#f7e5bc]">
                    Active Inventory Alerts ({unresolvedAlerts.length})
                  </h2>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  {unresolvedAlerts.length === 0 ? (
                    <p className="text-white/55">All stock levels are healthy.</p>
                  ) : (
                    unresolvedAlerts.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-950/20 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-amber-200">{a.message}</p>
                          {a.recommendedReorder > 0 && (
                            <p className="text-[11px] text-white/60">
                              Recommended reorder: {a.recommendedReorder}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => patchAction({ action: "resolve_alert", alertId: a.id })}
                          className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-[11px] text-white/80"
                        >
                          Resolve
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Movements */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-[#f7d996]" />
                  <h2 className="font-editorial text-xl text-[#f7e5bc]">
                    Recent Stock Movements
                  </h2>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  {data.transactions.slice(0, 8).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2"
                    >
                      <div>
                        <p className="font-medium text-[#fcf7ee]">{tx.ingredientName}</p>
                        <p className="text-[10px] text-white/50">
                          {tx.type} · {tx.reason}
                        </p>
                      </div>
                      <span
                        className={`font-semibold ${
                          tx.quantityChanged >= 0 ? "text-emerald-300" : "text-red-300"
                        }`}
                      >
                        {tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INGREDIENTS */}
        {tab === "ingredients" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction({
                  action: "add_ingredient",
                  name: ingName,
                  category: ingCat,
                  unit: ingUnit,
                  currentStock: Number(ingStock),
                  minStock: Number(ingMin),
                  purchasePrice: Number(ingPrice),
                  expiryDate: ingExpiry,
                  storageLocation: ingLoc,
                });
                setIngName("");
              }}
              className="space-y-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5 text-xs lg:col-span-4"
            >
              <h2 className="font-editorial text-xl text-[#f7e5bc]">Add Ingredient</h2>
              <input
                type="text"
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="Ingredient Name"
                required
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={ingCat}
                  onChange={(e) => setIngCat(e.target.value)}
                  placeholder="Category"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
                <select
                  value={ingUnit}
                  onChange={(e) => setIngUnit(e.target.value as InventoryUnit)}
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                >
                  {["kg", "gram", "litre", "ml", "pieces"].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={ingStock}
                  onChange={(e) => setIngStock(e.target.value)}
                  placeholder="Stock"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
                <input
                  type="number"
                  step="0.01"
                  value={ingMin}
                  onChange={(e) => setIngMin(e.target.value)}
                  placeholder="Min"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
                <input
                  type="number"
                  step="0.01"
                  value={ingPrice}
                  onChange={(e) => setIngPrice(e.target.value)}
                  placeholder="Price $"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </div>
              <input
                type="date"
                value={ingExpiry}
                onChange={(e) => setIngExpiry(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              />
              <input
                type="text"
                value={ingLoc}
                onChange={(e) => setIngLoc(e.target.value)}
                placeholder="Storage Location"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2.5 font-bold text-[#180e04] uppercase"
              >
                Save Ingredient
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-8">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ingredients..."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2 text-sm text-[#fcf7ee]"
              />
              <div className="space-y-2 text-xs">
                {filteredIngredients.map((i) => (
                  <div
                    key={i.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-[#fcf7ee]">
                        {i.name} <span className="text-white/45">({i.id})</span>
                      </p>
                      <p className="text-white/60">
                        {i.category} · {i.storageLocation} · ${i.purchasePrice}/{i.unit}
                        {i.expiryDate ? ` · Exp: ${i.expiryDate}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[#f7d996]">
                        {i.currentStock} {i.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          patchAction({ action: "toggle_ingredient", ingredientId: i.id })
                        }
                        className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-[11px]"
                      >
                        {i.active ? "Active" : "Inactive"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RECIPES & MENU */}
        {tab === "recipes" && data && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!recIngId) return;
                const existing = data.recipes.find((r) => r.dishId === recDishId)?.ingredients || [];
                const next = [
                  ...existing.filter((x) => x.ingredientId !== recIngId),
                  { ingredientId: recIngId, quantity: Number(recQty) || 0.1 },
                ];
                postAction({ action: "save_recipe", dishId: recDishId, ingredients: next });
              }}
              className="space-y-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5 text-xs"
            >
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4 text-[#f7d996]" />
                <h2 className="font-editorial text-xl text-[#f7e5bc]">Configure Dish Recipe</h2>
              </div>
              <select
                value={recDishId}
                onChange={(e) => setRecDishId(e.target.value as typeof recDishId)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              >
                {DISHES.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={recIngId}
                  onChange={(e) => setRecIngId(e.target.value)}
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                >
                  <option value="">Select Ingredient</option>
                  {data.ingredients.map((i) => (
                    <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={recQty}
                  onChange={(e) => setRecQty(e.target.value)}
                  placeholder="Qty per dish"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 font-bold text-[#180e04] uppercase"
              >
                Add Ingredient to Recipe
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs">
              <h2 className="font-editorial text-xl text-[#f7e5bc]">
                Menu Preparability (Live Stock Check)
              </h2>
              <div className="mt-3 space-y-2">
                {data.dishAvailability.map((d) => (
                  <div
                    key={d.dishId}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                  >
                    <span>{d.name}</span>
                    <span
                      className={`font-semibold ${
                        d.canPrepare ? "text-emerald-300" : "text-red-300"
                      }`}
                    >
                      {d.canPrepare ? "Preparable" : `Missing: ${d.missing.join(", ")}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SUPPLIERS & POs */}
        {tab === "suppliers" && data && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction({
                  action: "add_supplier",
                  name: supName,
                  contactPerson: supContact,
                  phone: supPhone,
                });
                setSupName("");
              }}
              className="space-y-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5 text-xs"
            >
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#f7d996]" />
                <h2 className="font-editorial text-xl text-[#f7e5bc]">Add Supplier</h2>
              </div>
              <input
                type="text"
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Supplier Name"
                required
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  placeholder="Contact Person"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
                <input
                  type="text"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="Phone"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 font-bold text-[#180e04] uppercase"
              >
                Save Supplier
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction({
                  action: "create_po",
                  supplierId: poSupId,
                  ingredientId: poIngId,
                  quantity: Number(poQty),
                });
              }}
              className="space-y-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5 text-xs"
            >
              <h2 className="font-editorial text-xl text-[#f7e5bc]">Create Purchase Order</h2>
              <select
                value={poSupId}
                onChange={(e) => setPoSupId(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              >
                <option value="">Select Supplier</option>
                {data.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={poIngId}
                  onChange={(e) => setPoIngId(e.target.value)}
                  required
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                >
                  <option value="">Select Ingredient</option>
                  {data.ingredients.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                  placeholder="Quantity"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 font-bold text-[#180e04] uppercase"
              >
                Create Purchase Order
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs lg:col-span-2">
              <h3 className="font-editorial text-xl text-[#f7e5bc]">Purchase Orders</h3>
              <div className="mt-3 space-y-2">
                {data.purchaseOrders.map((po) => (
                  <div
                    key={po.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 px-4 py-3"
                  >
                    <div>
                      <p className="font-semibold text-[#f7d996]">
                        {po.id} · {po.supplierName}
                      </p>
                      <p className="text-white/70">
                        {po.items.map((i) => `${i.quantity} ${i.ingredientName}`).join(", ")} · $
                        {po.totalCost.toFixed(2)}
                      </p>
                    </div>
                    {po.status === "PENDING" ? (
                      <button
                        type="button"
                        onClick={() => patchAction({ action: "receive_po", poId: po.id })}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-500/20 px-3.5 py-1.5 font-semibold text-emerald-200 border border-emerald-400/40"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Receive Stock
                      </button>
                    ) : (
                      <span className="text-emerald-300 font-semibold">RECEIVED</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: WASTAGE */}
        {tab === "wastage" && data && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction({
                  action: "record_wastage",
                  ingredientId: wstIngId,
                  quantity: Number(wstQty),
                  reason: wstReason,
                });
              }}
              className="space-y-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5 text-xs"
            >
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-red-300" />
                <h2 className="font-editorial text-xl text-[#f7e5bc]">Record Wastage</h2>
              </div>
              <select
                value={wstIngId}
                onChange={(e) => setWstIngId(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
              >
                <option value="">Select Ingredient</option>
                {data.ingredients.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({i.currentStock} {i.unit})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={wstQty}
                  onChange={(e) => setWstQty(e.target.value)}
                  placeholder="Wasted Qty"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
                <input
                  type="text"
                  value={wstReason}
                  onChange={(e) => setWstReason(e.target.value)}
                  placeholder="Reason"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </div>
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-red-500/80 py-2 font-bold text-white uppercase"
              >
                Record Wastage
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs">
              <h2 className="font-editorial text-xl text-[#f7e5bc]">Wastage History</h2>
              <div className="mt-3 space-y-2">
                {data.wastage.map((w) => (
                  <div
                    key={w.id}
                    className="flex justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#fcf7ee]">{w.ingredientName}</p>
                      <p className="text-white/55">{w.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-300">-{w.quantity}</p>
                      <p className="text-white/50">Loss: ${w.estimatedLoss.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
