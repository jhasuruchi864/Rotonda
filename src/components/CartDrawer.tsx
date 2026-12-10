"use client";

import React from "react";
import Image from "next/image";
import { X, Plus, Minus, Trash2, ShoppingBag, CheckCircle2, Info } from "lucide-react";
import { Dish } from "@/data/dishes";

export interface CartItem {
  dish: Dish;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (dishId: Dish["id"], delta: number) => void;
  onRemoveItem: (dishId: Dish["id"]) => void;
  onClearCart: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [demoSubmitted, setDemoSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) setDemoSubmitted(false);
  }, [isOpen]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.dish.price * item.quantity,
    0
  );
  const serviceFee = subtotal > 0 ? subtotal * 0.08 : 0;
  const total = subtotal + serviceFee;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Order Cart"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#e2bc73]/25 bg-[#120b08]/95 text-[#f9f5ee] shadow-2xl backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#e7c682]" />
              <h2 className="font-editorial text-2xl tracking-wide text-[#f7e5bc]">
                Your Table Order
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-white/55">
              Demo ordering drawer · No real payment processed
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:border-[#e2bc73]/50 hover:text-white"
            aria-label="Close order drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Demo Notice Banner */}
        <div className="mx-6 mt-4 flex items-start gap-2.5 rounded-xl border border-[#e2bc73]/25 bg-[#e2bc73]/10 px-3.5 py-2.5 text-xs text-[#f3dba8]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#e7c682]" />
          <span>
            <strong>Demo Mode:</strong> Ordering &amp; checkout are interactive
            previews using sample menu pricing. No backend payment is connected.
          </span>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {demoSubmitted ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-editorial text-2xl text-[#f7e5bc]">
                Demo Order Preview Placed
              </h3>
              <p className="mt-2 max-w-xs text-sm text-white/70">
                Your simulated kitchen ticket has been generated. Connect a
                payment &amp; POS backend to accept live orders.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClearCart();
                  setDemoSubmitted(false);
                  onClose();
                }}
                className="mt-6 cursor-pointer rounded-full border border-[#e2bc73]/50 bg-[#e2bc73]/15 px-6 py-2.5 text-xs font-semibold tracking-widest text-[#f7e5bc] uppercase transition hover:bg-[#e2bc73]/25"
              >
                Done
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/35">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-editorial text-xl text-white/80">
                Your plate selection is empty
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/50">
                Spin the marble table or explore our menu to add signature
                courses to your order.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map(({ dish, quantity }) => (
                <li
                  key={dish.id}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition-colors hover:border-[#e2bc73]/30"
                >
                  <div className="relative h-16 w-16 shrink-0 rounded-xl bg-black/30 p-1">
                    <Image
                      src={dish.image}
                      alt={dish.name}
                      fill
                      sizes="64px"
                      className="object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-[#faf2e3]">
                        {dish.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(dish.id)}
                        className="cursor-pointer text-white/40 transition-colors hover:text-rose-400"
                        aria-label={`Remove ${dish.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-white/50">{dish.category}</p>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(dish.id, -1)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
                          aria-label={`Decrease quantity of ${dish.name}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-semibold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(dish.id, 1)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
                          aria-label={`Increase quantity of ${dish.name}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-[#f3d493]">
                        ${(dish.price * quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && !demoSubmitted && (
          <div className="border-t border-white/10 bg-black/30 px-6 py-5">
            <div className="space-y-2 text-xs text-white/70">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Hospitality &amp; Prep (8% Demo)</span>
                <span>${serviceFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2.5 text-base font-semibold text-[#f7e5bc]">
                <span>Total (Demo)</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDemoSubmitted(true)}
              className="mt-4 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f3d89b] via-[#dfb568] to-[#b8893c] py-3 text-xs font-bold tracking-[0.18em] text-[#1c1208] uppercase shadow-[0_10px_30px_rgba(223,181,104,0.28)] transition hover:brightness-105"
            >
              Submit Demo Order
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
