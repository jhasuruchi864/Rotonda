"use client";

import React from "react";
import Navbar from "@/components/Navbar";
import OpeningReveal from "@/components/OpeningReveal";
import RotondaHeroTable from "@/components/RotondaHeroTable";
import MenuSection from "@/components/MenuSection";
import AboutSection from "@/components/AboutSection";
import ReservationSection from "@/components/ReservationSection";
import DishDetailModal from "@/components/DishDetailModal";
import CartDrawer, { CartItem } from "@/components/CartDrawer";
import RotondaConcierge from "@/components/RotondaConcierge";
import QuickPortalMenu from "@/components/QuickPortalMenu";
import { DISHES, Dish } from "@/data/dishes";

export default function HomePage() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [activeSection, setActiveSection] = React.useState("home");
  const [inspectedDish, setInspectedDish] = React.useState<Dish | null>(null);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [cartItems, setCartItems] = React.useState<CartItem[]>([]);
  const [revealDone, setRevealDone] = React.useState(false);
  const [requestedTableIndex, setRequestedTableIndex] = React.useState<{
    index: number;
    nonce: number;
  } | null>(null);

  const activeDish = DISHES[activeIndex];

  // Observe visible section for Navbar active indicator
  React.useEffect(() => {
    const ids = ["home", "menu", "about", "reservation", "contact"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleAddToCart = React.useCallback((dish: Dish, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.dish.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dish.id === dish.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { dish, quantity }];
    });
  }, []);

  const handleUpdateQty = React.useCallback(
    (dishId: Dish["id"], delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.dish.id === dishId
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const handleRemoveItem = React.useCallback((dishId: Dish["id"]) => {
    setCartItems((prev) => prev.filter((item) => item.dish.id !== dishId));
  }, []);

  const handleClearCart = React.useCallback(() => {
    setCartItems([]);
  }, []);

  const handleSelectOnTable = React.useCallback((index: number) => {
    setRequestedTableIndex((prev) => ({
      index,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <div className="relative min-h-screen">
      {!revealDone && (
        <OpeningReveal onComplete={() => setRevealDone(true)} />
      )}

      <Navbar
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        activeSection={activeSection}
        accentColor={activeDish.theme.accent}
      />

      <main>
        <RotondaHeroTable
          activeIndex={activeIndex}
          onActiveIndexChange={setActiveIndex}
          onInspectDish={setInspectedDish}
          onAddToCart={handleAddToCart}
          requestedTableIndex={requestedTableIndex}
        />

        <MenuSection
          activeDishId={activeDish.id}
          onSelectOnTable={handleSelectOnTable}
          onInspectDish={setInspectedDish}
          onAddToCart={handleAddToCart}
        />

        <AboutSection />

        <ReservationSection />
      </main>

      <DishDetailModal
        dish={inspectedDish}
        onClose={() => setInspectedDish(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <RotondaConcierge onAddToCart={handleAddToCart} />
      <QuickPortalMenu />
    </div>
  );
}
