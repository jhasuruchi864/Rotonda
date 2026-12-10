"use client";

import React from "react";
import Link from "next/link";
import { Crown, ChefHat, Clock, LayoutGrid, Package, X } from "lucide-react";

export default function QuickPortalMenu() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="fixed bottom-16 left-5 z-50 sm:bottom-20 sm:left-8">
      {open && (
        <div className="mb-3 w-60 overflow-hidden rounded-2xl border border-[#e2bc73]/35 bg-[#0c0805]/95 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          <Link
            href="/membership"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#fcf7ee] transition hover:bg-[#e5a93b]/15 hover:text-[#f7d996]"
          >
            <Crown className="h-4 w-4 text-[#e5a93b]" />
            <span>Royal Membership</span>
          </Link>
          <Link
            href="/track"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#fcf7ee] transition hover:bg-[#e5a93b]/15 hover:text-[#f7d996]"
          >
            <Clock className="h-4 w-4 text-[#e5a93b]" />
            <span>Live Order Tracking</span>
          </Link>
          <Link
            href="/kitchen"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#fcf7ee] transition hover:bg-[#e5a93b]/15 hover:text-[#f7d996]"
          >
            <ChefHat className="h-4 w-4 text-[#e5a93b]" />
            <span>Kitchen &amp; QR Manager</span>
          </Link>
          <Link
            href="/inventory"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#fcf7ee] transition hover:bg-[#e5a93b]/15 hover:text-[#f7d996]"
          >
            <Package className="h-4 w-4 text-[#e5a93b]" />
            <span>Smart Inventory</span>
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Rotonda Dashboards"
        title="Rotonda Dashboards"
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#e2bc73]/50 bg-[#120b05]/90 text-[#f7d996] shadow-[0_10px_28px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:scale-105 hover:border-[#f7d996]"
      >
        {open ? <X className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
      </button>
    </div>
  );
}
