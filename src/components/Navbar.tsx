"use client";

import React from "react";
import { ShoppingBag, Menu, X } from "lucide-react";

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  activeSection: string;
  accentColor: string;
}

const NAV_LINKS = [
  { label: "Home", href: "#home", id: "home" },
  { label: "Menu", href: "#menu", id: "menu" },
  { label: "About", href: "#about", id: "about" },
  { label: "Reservation", href: "#reservation", id: "reservation" },
  { label: "Contact", href: "#contact", id: "contact" },
];

export default function Navbar({
  cartCount,
  onOpenCart,
  activeSection,
  accentColor,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 transition-colors duration-500">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
        {/* Brand Mark */}
        <a
          href="#home"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="Rotonda Home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#e2bc73]/50 bg-[#1a110b]/70 shadow-[0_0_20px_rgba(226,188,115,0.2)] transition-transform duration-500 group-hover:rotate-45">
            {/* Minimalist four-petal rotonda emblem */}
            <svg
              viewBox="0 0 36 36"
              className="h-5 w-5 text-[#f0d192]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="18" cy="12" r="5" />
              <circle cx="18" cy="24" r="5" />
              <circle cx="12" cy="18" r="5" />
              <circle cx="24" cy="18" r="5" />
            </svg>
          </span>
          <span className="font-editorial text-lg tracking-[0.28em] text-[#f5dfab] sm:text-xl">
            ROTONDA
          </span>
        </a>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 rounded-full border border-white/10 bg-black/25 px-7 py-2.5 backdrop-blur-md md:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                className={`relative text-xs font-medium tracking-[0.14em] uppercase transition-colors duration-300 ${
                  isActive
                    ? "text-[#f7e2b2]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {link.label}
                <span
                  className={`absolute -bottom-1.5 left-0 right-0 h-[1.5px] rounded-full transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                  style={{ backgroundColor: accentColor }}
                />
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCart}
            className="flex cursor-pointer items-center gap-2.5 rounded-full border border-[#e2bc73]/45 bg-[#160f0b]/70 px-4 py-2 text-xs font-medium tracking-wider text-[#f8e7c2] backdrop-blur-md transition-all duration-300 hover:border-[#f0d192] hover:bg-[#241812]"
            aria-label={`Open order cart, ${cartCount} items`}
          >
            <ShoppingBag className="h-4 w-4 text-[#e7c682]" />
            <span>Cart ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/35 text-white backdrop-blur-md md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="mx-4 rounded-2xl border border-[#e2bc73]/25 bg-[#140c08]/95 p-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-medium tracking-wider text-white/85 uppercase transition-colors hover:bg-white/5 hover:text-[#f5dfab]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
