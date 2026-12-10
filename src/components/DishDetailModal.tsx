"use client";

import React from "react";
import Image from "next/image";
import { X, Clock, Flame, Wine, Plus, Minus, ShoppingBag } from "lucide-react";
import { Dish } from "@/data/dishes";
import DishReviewsPanel from "@/components/DishReviewsPanel";

interface DishDetailModalProps {
  dish: Dish | null;
  onClose: () => void;
  onAddToCart: (dish: Dish, quantity: number) => void;
}

export default function DishDetailModal({
  dish,
  onClose,
  onAddToCart,
}: DishDetailModalProps) {
  const [qty, setQty] = React.useState(1);

  React.useEffect(() => {
    setQty(1);
  }, [dish]);

  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dish) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [dish, onClose]);

  if (!dish) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${dish.name} details`}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative z-10 grid max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#e2bc73]/30 bg-[#150d09] shadow-[0_32px_90px_rgba(0,0,0,0.75)] md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/80 transition hover:border-[#e2bc73]/60 hover:text-white"
          aria-label="Close dish details"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Image Stage */}
        <div
          className="relative flex items-center justify-center p-8 md:col-span-5"
          style={{
            background: `radial-gradient(circle at center, ${dish.theme.bgRadial} 0%, ${dish.theme.bgBase} 100%)`,
          }}
        >
          <div className="relative h-56 w-56 sm:h-64 sm:w-64">
            <Image
              src={dish.image}
              alt={dish.name}
              fill
              sizes="(max-width: 768px) 224px, 256px"
              className="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.65)]"
            />
          </div>
        </div>

        {/* Right Details */}
        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-[11px] font-semibold tracking-widest uppercase"
                style={{
                  backgroundColor: dish.theme.badgeBg,
                  color: dish.theme.accentText,
                }}
              >
                {dish.category}
              </span>
              <span className="flex items-center gap-1 text-xs text-white/55">
                <Clock className="h-3.5 w-3.5" /> {dish.prepTime}
              </span>
              <span className="flex items-center gap-1 text-xs text-white/55">
                <Flame className="h-3.5 w-3.5" /> {dish.calories}
              </span>
            </div>

            <h3 className="font-editorial mt-3 text-3xl text-[#f7e5bc]">
              {dish.name}
            </h3>
            <p className="mt-1 text-sm text-white/65">{dish.subtitle}</p>

            <p className="mt-4 text-sm leading-relaxed text-white/80">
              {dish.fullDescription}
            </p>

            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#e7c682] uppercase">
                Key Ingredients
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {dish.ingredients.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/80"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-white/70">
              <Wine className="h-4 w-4 shrink-0 text-[#e7c682]" />
              <span>
                <strong className="text-[#f7e5bc]">Sommelier Pairing:</strong>{" "}
                {dish.pairing}
              </span>
            </div>

            <p className="mt-3 text-[11px] text-white/45">
              Allergens: {dish.allergens.join(", ")}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div>
              <span className="block text-[11px] tracking-widest text-white/50 uppercase">
                Course Price
              </span>
              <span className="font-editorial text-3xl font-semibold text-[#f7e5bc]">
                ${dish.price.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/75 hover:bg-white/10"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[24px] text-center text-sm font-semibold">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/75 hover:bg-white/10"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(dish, qty);
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f3d89b] via-[#dfb568] to-[#b8893c] px-5 py-2.5 text-xs font-bold tracking-wider text-[#1a1007] uppercase shadow-[0_10px_24px_rgba(223,181,104,0.28)] transition hover:brightness-105"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add to Order
              </button>
            </div>
          </div>
          <DishReviewsPanel dishId={dish.id} />
        </div>
      </div>
    </div>
  );
}
