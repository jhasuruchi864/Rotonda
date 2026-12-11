"use client";

import React from "react";
import AdminShell from "@/components/AdminShell";
import type { AdminSettings } from "@/lib/admin-settings-db";

export default function AdminSettingsPage() {
  const [settings, setSettings] = React.useState<AdminSettings | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings(d.settings);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    if (res.ok) setSavedMsg("Settings saved successfully.");
  };

  return (
    <AdminShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
            System Configuration
          </p>
          <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3]">
            Private Admin Settings
          </h1>
        </div>

        {settings && (
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-6 text-xs"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-white/70">Restaurant Name</span>
                <input
                  type="text"
                  value={settings.restaurantName}
                  onChange={(e) =>
                    setSettings({ ...settings, restaurantName: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">Opening Hours</span>
                <input
                  type="text"
                  value={settings.openingHours}
                  onChange={(e) =>
                    setSettings({ ...settings, openingHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">Contact Phone</span>
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">Contact Email</span>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">Tax Rate (%)</span>
                <input
                  type="number"
                  step="0.5"
                  value={settings.taxRatePercent}
                  onChange={(e) =>
                    setSettings({ ...settings, taxRatePercent: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">Service Charge (%)</span>
                <input
                  type="number"
                  step="0.5"
                  value={settings.serviceChargePercent}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      serviceChargePercent: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[#fcf7ee]"
                />
              </label>
            </div>

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              {(
                [
                  { key: "autoConfirmReservations", label: "Auto-Confirm Reservations" },
                  { key: "enableQrOrdering", label: "Enable Smart QR Ordering" },
                  { key: "enableAiConcierge", label: "Enable AI Concierge" },
                  { key: "enableLoyaltyPoints", label: "Enable Loyalty Points" },
                ] as const
              ).map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                >
                  <span>{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={settings[toggle.key]}
                    onChange={(e) =>
                      setSettings({ ...settings, [toggle.key]: e.target.checked })
                    }
                    className="accent-[#e5a93b]"
                  />
                </label>
              ))}
            </div>

            {savedMsg && <p className="text-emerald-300">{savedMsg}</p>}

            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-6 py-2.5 font-bold text-[#180e04] uppercase"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
