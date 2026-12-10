"use client";

import React from "react";
import {
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  MapPin,
  Sparkles,
  Search,
  ShieldCheck,
  XCircle,
  UserCheck,
  Check,
} from "lucide-react";
import type {
  Reservation,
  ReservationStatus,
  RestaurantTable,
  SeatingZone,
} from "@/lib/reservations-db";

interface TableWithAvailability extends RestaurantTable {
  isAvailable: boolean;
  fitsGuests: boolean;
  matchesZone: boolean;
}

interface SlotAvailability {
  time: string;
  availableCount: number;
}

interface AdminStats {
  total: number;
  today: number;
  confirmed: number;
  arrived: number;
  completed: number;
  cancelled: number;
}

const OCCASIONS = [
  "None",
  "Birthday",
  "Anniversary",
  "Date Night",
  "Business Dinner",
];

const ZONES: { value: "all" | SeatingZone; label: string }[] = [
  { value: "all", label: "All Areas" },
  { value: "indoor", label: "Indoor" },
  { value: "outdoor", label: "Outdoor" },
  { value: "private", label: "Private Dining" },
];

const STATUS_BADGE: Record<ReservationStatus, string> = {
  PENDING: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  CONFIRMED: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  ARRIVED: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  COMPLETED: "border-white/25 bg-white/10 text-white/75",
  CANCELLED: "border-red-400/40 bg-red-500/15 text-red-200",
};

export default function ReservationSection() {
  const [activeTab, setActiveTab] = React.useState<"book" | "my" | "admin">("book");

  // Booking form state
  const [date, setDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [time, setTime] = React.useState("7:30 PM");
  const [guests, setGuests] = React.useState(2);
  const [zone, setZone] = React.useState<"all" | SeatingZone>("all");
  const [occasion, setOccasion] = React.useState("None");
  const [specialRequests, setSpecialRequests] = React.useState("");
  const [guestName, setGuestName] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [selectedTableId, setSelectedTableId] = React.useState<string>("");

  // Availability state
  const [tables, setTables] = React.useState<TableWithAvailability[]>([]);
  const [slots, setSlots] = React.useState<SlotAvailability[]>([]);
  const [loadingAvail, setLoadingAvail] = React.useState(false);

  // Submission state
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = React.useState<Reservation | null>(null);

  // My Reservations state
  const [lookupEmail, setLookupEmail] = React.useState("");
  const [myReservations, setMyReservations] = React.useState<Reservation[]>([]);
  const [loadingMy, setLoadingMy] = React.useState(false);

  // Admin state
  const [adminReservations, setAdminReservations] = React.useState<Reservation[]>([]);
  const [adminStats, setAdminStats] = React.useState<AdminStats | null>(null);
  const [adminSearch, setAdminSearch] = React.useState("");
  const [adminStatusFilter, setAdminStatusFilter] = React.useState<"ALL" | ReservationStatus>("ALL");
  const [loadingAdmin, setLoadingAdmin] = React.useState(false);

  const fetchAvailability = React.useCallback(async () => {
    if (!date || !time) return;
    setLoadingAvail(true);
    try {
      const params = new URLSearchParams({
        date,
        time,
        guests: String(guests),
        zone,
      });
      const res = await fetch(`/api/reservations/availability?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTables(data.tables || []);
        setSlots(data.slots || []);
        // Clear selected table if it became unavailable or too small
        setSelectedTableId((prev) => {
          const found = (data.tables as TableWithAvailability[]).find((t) => t.id === prev);
          if (!found || !found.isAvailable || !found.fitsGuests) return "";
          return prev;
        });
      }
    } finally {
      setLoadingAvail(false);
    }
  }, [date, time, guests, zone]);

  React.useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const fetchMyReservations = React.useCallback(async (emailToFetch: string) => {
    if (!emailToFetch.trim()) return;
    setLoadingMy(true);
    try {
      const res = await fetch(
        `/api/reservations?email=${encodeURIComponent(emailToFetch.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        setMyReservations(data.reservations || []);
      }
    } finally {
      setLoadingMy(false);
    }
  }, []);

  const fetchAdminReservations = React.useCallback(async () => {
    setLoadingAdmin(true);
    try {
      const res = await fetch("/api/reservations?admin=1");
      if (res.ok) {
        const data = await res.json();
        setAdminReservations(data.reservations || []);
        setAdminStats(data.stats || null);
      }
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  React.useEffect(() => {
    if (activeTab === "admin") {
      fetchAdminReservations();
    } else if (activeTab === "my" && lookupEmail.trim()) {
      fetchMyReservations(lookupEmail);
    }
  }, [activeTab, fetchAdminReservations, fetchMyReservations, lookupEmail]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTableId) {
      setFormError("Please select an available table from the floor layout.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          time,
          guests,
          tableId: selectedTableId,
          zone,
          occasion,
          specialRequests,
          guestName,
          guestEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to complete reservation.");
      }

      setConfirmedBooking(data.reservation);
      setLookupEmail(guestEmail);
      fetchAvailability();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: ReservationStatus) => {
    const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      fetchAvailability();
      if (activeTab === "admin") fetchAdminReservations();
      if (activeTab === "my" && lookupEmail) fetchMyReservations(lookupEmail);
    }
  };

  const filteredAdmin = adminReservations.filter((r) => {
    const matchesStatus = adminStatusFilter === "ALL" || r.status === adminStatusFilter;
    const q = adminSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.guestName.toLowerCase().includes(q) ||
      r.guestEmail.toLowerCase().includes(q) ||
      r.tableName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <section
      id="reservation"
      className="relative z-10 mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12"
    >
      {/* Header + Mode Switcher */}
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.32em] text-[#e7c682] uppercase">
            Evening Seating
          </p>
          <h2 className="font-editorial mt-2 text-4xl font-medium tracking-tight text-[#faf2e3] sm:text-5xl">
            Reserve Your Place at the Ring
          </h2>
        </div>

        <div className="flex flex-wrap gap-2 rounded-full border border-[#e2bc73]/30 bg-black/50 p-1.5 backdrop-blur-md">
          {[
            { id: "book", label: "Book a Table" },
            { id: "my", label: "My Reservations" },
            { id: "admin", label: "Admin Dashboard" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as "book" | "my" | "admin")}
              className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-[#f7d996] to-[#e5a93b] text-[#180e04]"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: BOOK A TABLE */}
      {activeTab === "book" && (
        <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Interactive Floor Layout */}
          <div className="glass-panel flex h-full flex-col rounded-[28px] p-6 sm:p-8 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h3 className="font-editorial text-2xl text-[#f7e5bc]">
                  Interactive Floor Layout
                </h3>
                <p className="text-xs text-white/60">
                  Select an available table for {guests} {guests === 1 ? "guest" : "guests"} on {date} at {time}
                </p>
              </div>
              {loadingAvail && (
                <span className="text-[11px] text-[#f0d192]">Updating...</span>
              )}
            </div>

            {/* Zone Filter */}
            <div className="mt-4 flex flex-wrap gap-2">
              {ZONES.map((z) => (
                <button
                  key={z.value}
                  type="button"
                  onClick={() => setZone(z.value)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    zone === z.value
                      ? "border-[#f0d192] bg-[#e5a93b]/20 text-[#f7d996]"
                      : "border-white/15 bg-black/30 text-white/65 hover:text-white"
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* 2D Floor Map */}
            <div className="relative mt-5 h-[360px] w-full overflow-hidden rounded-2xl border border-[#e2bc73]/25 bg-[radial-gradient(circle_at_50%_40%,rgba(229,169,59,0.08),rgba(10,7,4,0.95))]">
              {tables.map((t) => {
                const isSelected = selectedTableId === t.id;
                const disabled = !t.isAvailable || !t.fitsGuests || !t.matchesZone;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedTableId(t.id)}
                    style={{ left: `${t.x}%`, top: `${t.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? "z-10 scale-105 cursor-pointer border-[#f7d996] bg-[#e5a93b] text-[#180e04] shadow-[0_0_25px_rgba(229,169,59,0.55)]"
                        : !t.isAvailable
                        ? "cursor-not-allowed border-red-400/30 bg-red-950/50 text-red-200/70"
                        : !t.fitsGuests || !t.matchesZone
                        ? "cursor-not-allowed border-white/10 bg-black/40 text-white/30"
                        : "cursor-pointer border-[#e2bc73]/40 bg-black/70 text-[#fcf7ee] hover:border-[#f7d996] hover:bg-[#e5a93b]/15"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap">
                      <span>{t.id}</span>
                      <span className="opacity-75">· {t.capacity}p</span>
                    </div>
                    <div className="text-[10px] opacity-80 whitespace-nowrap">
                      {!t.isAvailable ? "Reserved" : isSelected ? "Selected" : t.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-5 text-[11px] text-white/70">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-[#e2bc73] bg-black/70" />
                Available
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e5a93b]" />
                Selected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
                Reserved
              </span>
            </div>
          </div>

          {/* Right: Booking Form or Confirmation */}
          <div className="glass-panel flex h-full flex-col justify-between rounded-[28px] p-6 sm:p-8 lg:col-span-6">
            {confirmedBooking ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <span className="rounded-full border border-[#e2bc73]/40 bg-[#e2bc73]/15 px-3 py-1 text-[11px] font-semibold tracking-widest text-[#f5dfab] uppercase">
                  Booking ID: {confirmedBooking.id}
                </span>
                <h3 className="font-editorial mt-3 text-3xl text-[#faf2e3]">
                  Table Confirmed for {confirmedBooking.guestName}
                </h3>
                <div className="mt-4 w-full max-w-md space-y-2 rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-xs text-white/80">
                  <p>
                    <strong className="text-[#f0d192]">Table:</strong> {confirmedBooking.tableName} ({confirmedBooking.tableId})
                  </p>
                  <p>
                    <strong className="text-[#f0d192]">Date &amp; Time:</strong> {confirmedBooking.date} at {confirmedBooking.time}
                  </p>
                  <p>
                    <strong className="text-[#f0d192]">Guests:</strong> {confirmedBooking.guests}
                  </p>
                  <p>
                    <strong className="text-[#f0d192]">Status:</strong> {confirmedBooking.status}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedBooking(null);
                      setActiveTab("my");
                    }}
                    className="cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#180e04] uppercase"
                  >
                    View My Reservations
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="cursor-pointer rounded-full border border-[#e2bc73]/50 bg-black/40 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#f7e5bc] uppercase"
                  >
                    Book Another Table
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs text-white/75">
                    <span className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#f0d192]">
                      <Calendar className="h-3.5 w-3.5" /> Date
                    </span>
                    <input
                      type="date"
                      value={date}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee] focus:border-[#e5a93b] focus:outline-none"
                    />
                  </label>

                  <label className="block text-xs text-white/75">
                    <span className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#f0d192]">
                      <Users className="h-3.5 w-3.5" /> Guests
                    </span>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee] focus:border-[#e5a93b] focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Guest" : "Guests"}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Available Time Slots */}
                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#f0d192]">
                    <Clock className="h-3.5 w-3.5" /> Time Slot
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((s) => {
                      const soldOut = s.availableCount === 0;
                      const active = time === s.time;
                      return (
                        <button
                          key={s.time}
                          type="button"
                          disabled={soldOut}
                          onClick={() => setTime(s.time)}
                          className={`cursor-pointer rounded-xl border px-2 py-2 text-xs font-medium transition ${
                            soldOut
                              ? "cursor-not-allowed border-white/10 bg-black/30 text-white/30 line-through"
                              : active
                              ? "border-[#f7d996] bg-[#e5a93b] text-[#180e04] font-semibold"
                              : "border-white/15 bg-black/40 text-white/80 hover:border-[#e2bc73]"
                          }`}
                        >
                          {s.time}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs text-white/75">
                    <span className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#f0d192]">
                      <Sparkles className="h-3.5 w-3.5" /> Occasion
                    </span>
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee] focus:border-[#e5a93b] focus:outline-none"
                    >
                      {OCCASIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="block text-xs text-white/75">
                    <span className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#f0d192]">
                      <MapPin className="h-3.5 w-3.5" /> Selected Table
                    </span>
                    <div className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee]">
                      {selectedTableId
                        ? tables.find((t) => t.id === selectedTableId)?.name || selectedTableId
                        : "Select on floor map"}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Special requests (allergies, seating preference, celebration notes)..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
                />

                {formError && (
                  <p className="rounded-xl border border-red-400/30 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] via-[#e5a93b] to-[#c98a2b] py-3 text-xs font-bold tracking-[0.2em] text-[#180e04] uppercase shadow-lg transition hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? "Confirming Reservation..." : "Confirm Table Reservation"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY RESERVATIONS */}
      {activeTab === "my" && (
        <div className="glass-panel rounded-[28px] p-6 sm:p-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMyReservations(lookupEmail);
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Enter your booking email to view reservations..."
              required
              className="flex-1 rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#180e04] uppercase"
            >
              <Search className="h-3.5 w-3.5" />
              Find Bookings
            </button>
          </form>

          <div className="mt-6 space-y-3">
            {loadingMy ? (
              <p className="text-sm text-white/60">Loading reservations...</p>
            ) : myReservations.length === 0 ? (
              <p className="text-sm text-white/60">
                No reservations found for this email yet.
              </p>
            ) : (
              myReservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#f7d996]">
                        {r.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${STATUS_BADGE[r.status]}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#fcf7ee]">
                      {r.tableName} · {r.date} at {r.time} · {r.guests} Guests
                    </p>
                    {r.occasion !== "None" && (
                      <p className="text-xs text-white/60">Occasion: {r.occasion}</p>
                    )}
                  </div>

                  {(r.status === "CONFIRMED" || r.status === "PENDING") && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(r.id, "CANCELLED")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-400/40 bg-red-500/10 px-4 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Booking
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ADMIN DASHBOARD */}
      {activeTab === "admin" && (
        <div className="glass-panel rounded-[28px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#f7d996]" />
              <h3 className="font-editorial text-2xl text-[#f7e5bc]">
                Admin Reservation Management
              </h3>
            </div>
            {adminStats && (
              <div className="flex flex-wrap gap-3 text-xs">
                <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-white/80">
                  Total: {adminStats.total}
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-emerald-200">
                  Confirmed: {adminStats.confirmed}
                </span>
                <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-sky-200">
                  Arrived: {adminStats.arrived}
                </span>
                <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-white/70">
                  Completed: {adminStats.completed}
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Search by booking ID, guest, email, or table..."
              className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
            />
            <select
              value={adminStatusFilter}
              onChange={(e) =>
                setAdminStatusFilter(e.target.value as "ALL" | ReservationStatus)
              }
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-[#fcf7ee] focus:border-[#e5a93b] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="ARRIVED">Arrived</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="mt-5 space-y-3">
            {loadingAdmin ? (
              <p className="text-sm text-white/60">Loading all reservations...</p>
            ) : filteredAdmin.length === 0 ? (
              <p className="text-sm text-white/60">No matching reservations.</p>
            ) : (
              filteredAdmin.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#f7d996]">
                        {r.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${STATUS_BADGE[r.status]}`}
                      >
                        {r.status}
                      </span>
                      <span className="text-xs text-white/55">{r.guestEmail}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#fcf7ee]">
                      {r.guestName} · {r.tableName} · {r.date} at {r.time} ({r.guests} guests)
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {r.status === "CONFIRMED" && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(r.id, "ARRIVED")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
                      >
                        <UserCheck className="h-3 w-3" /> Arrived
                      </button>
                    )}
                    {(r.status === "CONFIRMED" || r.status === "ARRIVED") && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(r.id, "COMPLETED")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25"
                      >
                        <Check className="h-3 w-3" /> Complete
                      </button>
                    )}
                    {r.status !== "CANCELLED" && r.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(r.id, "CANCELLED")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-400/40 bg-red-500/15 px-3 py-1 text-[11px] font-medium text-red-200 hover:bg-red-500/25"
                      >
                        <XCircle className="h-3 w-3" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
