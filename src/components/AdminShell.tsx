"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  Calendar,
  QrCode,
  ChefHat,
  Crown,
  MessageSquareHeart,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const SIDEBAR_GROUPS = [
  {
    title: "Main",
    items: [{ label: "Overview Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Restaurant Management",
    items: [
      { label: "AI Concierge", href: "/", icon: Sparkles },
      { label: "Reservations", href: "/#reservation", icon: Calendar },
      { label: "QR & Tables", href: "/kitchen", icon: QrCode },
      { label: "Kitchen Display", href: "/kitchen", icon: ChefHat },
    ],
  },
  {
    title: "Customer Management",
    items: [
      { label: "Loyalty & Membership", href: "/membership", icon: Crown },
      { label: "Food Reviews", href: "/#menu", icon: MessageSquareHeart },
    ],
  },
  {
    title: "Business Management",
    items: [
      { label: "Inventory Management", href: "/inventory", icon: Package },
      { label: "Analytics & Reports", href: "/admin/analytics", icon: BarChart3 },
    ],
  },
  {
    title: "System",
    items: [{ label: "Settings", href: "/admin/settings", icon: Settings }],
  },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        if (!d?.authenticated) {
          router.replace("/admin/login");
        } else {
          setChecking(false);
        }
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.replace("/admin/login");
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0704] text-[#f7d996]">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0b0704] text-[#fcf7ee]">
      {/* Mobile Header */}
      <div className="fixed top-0 right-0 left-0 z-40 flex items-center justify-between border-b border-[#e2bc73]/25 bg-[#0b0704]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <span className="font-editorial text-lg tracking-[0.2em] text-[#f7d996]">
          ROTONDA ADMIN
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          className="rounded-lg border border-white/15 p-2 text-[#f7d996]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#e2bc73]/20 bg-[#100a06] p-5 transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-white/10 pb-4">
          <p className="font-editorial text-xl tracking-[0.22em] text-[#f7d996]">
            ROTONDA
          </p>
          <p className="text-[11px] text-white/55">Private Admin Portal</p>
        </div>

        <nav className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-2 text-[10px] font-semibold tracking-[0.22em] text-[#e7c682]/70 uppercase">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-gradient-to-r from-[#f7d996] to-[#e5a93b] font-semibold text-[#180e04]"
                          : "text-white/75 hover:bg-white/5 hover:text-[#f7d996]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-300/85 transition hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-20 pb-10 sm:px-8 lg:pt-8">{children}</main>
    </div>
  );
}
