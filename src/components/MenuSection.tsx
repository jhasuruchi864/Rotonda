"use client";

import React from "react";
import Image from "next/image";
import { Plus, Eye, Sparkles, Clock } from "lucide-react";
import { DISHES, Dish } from "@/data/dishes";

interface MenuSectionProps {
  activeDishId: Dish["id"];
  onSelectOnTable: (index: number) => void;
  onInspectDish: (dish: Dish) => void;
  onAddToCart: (dish: Dish, quantity?: number) => void;
}

export default function MenuSection({
  activeDishId,
  onSelectOnTable,
  onInspectDish,
  onAddToCart,
}: MenuSectionProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("All");
  const categories = ["All", ...DISHES.map((d) => d.category)];

  const visibleDishes =
    selectedCategory === "All"
      ? DISHES
      : DISHES.filter((d) => d.category === selectedCategory);

  return (
    <section
      id="menu"
      className="relative z-10 mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12"
    >
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-10 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.32em] text-[#e7c682] uppercase">
            Curated Tasting Collection
          </p>
          <h2 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[#faf2e3] sm:text-5xl">
            Six Signature Plates
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
            Every course on the Rotonda ring is prepared to order. Select any
            plate to focus it on the marble table, inspect ingredients, or add it
            directly to your demo order.
          </p>
        </div>

        {/* Category Filter */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter menu by course category"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium tracking-wider transition-all duration-300 ${
                  active
                    ? "border-[#e2bc73] bg-[#e2bc73]/20 text-[#f9e6be]"
                    : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Grid */}
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleDishes.map((dish) => {
          const isCurrent = dish.id === activeDishId;
          return (
            <article
              key={dish.id}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 transition-all duration-500 ${
                isCurrent
                  ? "border-[#e2bc73]/60 bg-white/[0.06] shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                  : "border-white/10 bg-white/[0.025] hover:border-[#e2bc73]/35 hover:bg-white/[0.045]"
              }`}
            >
              {/* Subtle dish accent halo */}
              <div
                className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full opacity-25 blur-3xl transition-opacity duration-500 group-hover:opacity-45"
                style={{ backgroundColor: dish.theme.accent }}
              />

              <div>
                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.2em] uppercase"
                    style={{
                      backgroundColor: dish.theme.badgeBg,
                      color: dish.theme.accentText,
                    }}
                  >
                    {dish.category}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-white/50">
                    <Clock className="h-3.5 w-3.5" />
                    {dish.prepTime}
                  </span>
                </div>

                {/* Dish Visual */}
                <button
                  type="button"
                  onClick={() => onInspectDish(dish)}
                  className="relative mx-auto my-6 flex h-52 w-full cursor-pointer items-center justify-center focus:outline-none"
                  aria-label={`Inspect ${dish.name}`}
                >
                  <div
                    className="absolute bottom-3 h-7 w-40 rounded-full blur-lg transition-transform duration-500 group-hover:scale-110"
                    style={{ backgroundColor: "rgba(0,0,0,0.55)" }}
                  />
                  <Image
                    src={dish.image}
                    alt={dish.name}
                    fill
                    sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 320px"
                    className="object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                </button>

                {/* Title & Copy */}
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-editorial text-2xl font-medium text-[#faf2e3]">
                    {dish.name}
                  </h3>
                  <span className="font-editorial text-2xl font-semibold text-[#f3d493]">
                    ${dish.price.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-white/55">
                  {dish.subtitle}
                </p>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-white/70">
                  {dish.shortDescription}
                </p>

                {/* Ingredients preview */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {dish.ingredients.slice(0, 3).map((ing) => (
                    <span
                      key={ing}
                      className="rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[11px] text-white/70"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card Actions */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectDish(dish)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3.5 py-2 text-[11px] font-medium tracking-wider text-white/80 uppercase transition hover:border-[#e2bc73]/50 hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectOnTable(dish.index);
                      document
                        .getElementById("home")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3 py-2 text-[11px] font-medium tracking-wider text-white/75 uppercase transition hover:border-[#e2bc73]/50 hover:text-[#f7e5bc]"
                    title="Rotate this plate to front-center on the table"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#e7c682]" />
                    On Table
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onAddToCart(dish, 1)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f3d89b] via-[#dfb568] to-[#b8893c] px-4 py-2 text-[11px] font-bold tracking-wider text-[#1a1007] uppercase shadow-[0_6px_18px_rgba(223,181,104,0.22)] transition hover:brightness-105"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
