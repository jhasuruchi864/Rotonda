"use client";

import React from "react";
import { Calendar, Clock, Users, Info, CheckCircle2, MapPin, Phone, Mail } from "lucide-react";
import { RESTAURANT_INFO } from "@/data/dishes";

export default function ReservationSection() {
  const [date, setDate] = React.useState("2026-12-12");
  const [time, setTime] = React.useState("7:30 PM");
  const [guests, setGuests] = React.useState("2 Guests");
  const [seating, setSeating] = React.useState("Ivory Marble Ring");
  const [guestName, setGuestName] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <>
      <section
        id="reservation"
        className="relative z-10 mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Copy */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.32em] text-[#e7c682] uppercase">
              Evening Seating
            </p>
            <h2 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[#faf2e3] sm:text-5xl">
              Reserve Your Place at the Ring
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/70">
              Preview our evening seating selector below. Choose your preferred
              time and seating ambiance around the rotating ivory marble salon.
            </p>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#e2bc73]/30 bg-[#e2bc73]/10 p-4 text-xs leading-relaxed text-[#f5dfab]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#e7c682]" />
              <span>
                <strong>Demo Reservation Interface:</strong> Submissions display
                an interactive confirmation preview only. No live booking backend
                is connected.
              </span>
            </div>
          </div>

          {/* Right Form */}
          <div className="glass-panel rounded-[28px] p-6 sm:p-8 lg:col-span-7">
            {submitted ? (
              <div className="flex flex-col items-center py-8 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <span className="rounded-full border border-[#e2bc73]/35 bg-[#e2bc73]/15 px-3 py-1 text-[10px] font-semibold tracking-widest text-[#f5dfab] uppercase">
                  Demo Confirmation Preview
                </span>
                <h3 className="font-editorial mt-3 text-3xl text-[#faf2e3]">
                  Table Preview Held for {guestName || "Honored Guest"}
                </h3>
                <p className="mt-2 max-w-md text-sm text-white/70">
                  {guests} · {date} at {time} · {seating}. This is a simulated
                  reservation preview—connect a booking API for live tables.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 cursor-pointer rounded-full border border-[#e2bc73]/50 bg-[#e2bc73]/15 px-6 py-2.5 text-xs font-semibold tracking-widest text-[#f7e5bc] uppercase transition hover:bg-[#e2bc73]/25"
                >
                  Modify Demo Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="font-editorial text-2xl text-[#f7e5bc]">
                    Demo Table Request
                  </span>
                  <span className="rounded-full border border-[#e2bc73]/30 bg-[#e2bc73]/10 px-3 py-1 text-[10px] font-semibold tracking-widest text-[#f3d493] uppercase">
                    Demo Mode
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                      <Calendar className="h-3.5 w-3.5 text-[#e7c682]" />
                      Date
                    </span>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e2bc73] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                      <Clock className="h-3.5 w-3.5 text-[#e7c682]" />
                      Seating
                    </span>
                    <select
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e2bc73] focus:outline-none"
                    >
                      <option value="5:30 PM">5:30 PM</option>
                      <option value="6:45 PM">6:45 PM</option>
                      <option value="7:30 PM">7:30 PM</option>
                      <option value="8:45 PM">8:45 PM</option>
                      <option value="9:45 PM">9:45 PM</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                      <Users className="h-3.5 w-3.5 text-[#e7c682]" />
                      Party
                    </span>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e2bc73] focus:outline-none"
                    >
                      <option value="2 Guests">2 Guests</option>
                      <option value="4 Guests">4 Guests</option>
                      <option value="6 Guests">6 Guests</option>
                      <option value="8 Guests (Full Ring)">
                        8 Guests (Full Ring)
                      </option>
                    </select>
                  </label>
                </div>

                <div>
                  <span className="mb-2 block text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                    Preferred Experience
                  </span>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {["Ivory Marble Ring", "Private Salon Alcove"].map(
                      (option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setSeating(option)}
                          className={`cursor-pointer rounded-xl border px-4 py-2.5 text-left text-xs font-medium transition ${
                            seating === option
                              ? "border-[#e2bc73] bg-[#e2bc73]/15 text-[#f9e6be]"
                              : "border-white/12 bg-black/30 text-white/70 hover:border-white/25"
                          }`}
                        >
                          {option}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                      Guest Name
                    </span>
                    <input
                      type="text"
                      placeholder="Elena Vance"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#e2bc73] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                      Email (Demo)
                    </span>
                    <input
                      type="email"
                      placeholder="elena@example.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#e2bc73] focus:outline-none"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f3d89b] via-[#dfb568] to-[#b8893c] py-3.5 text-xs font-bold tracking-[0.2em] text-[#1a1007] uppercase shadow-[0_10px_30px_rgba(223,181,104,0.28)] transition hover:brightness-105"
                >
                  Preview Demo Reservation
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer
        id="contact"
        className="relative z-10 border-t border-white/10 bg-black/35 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-3 lg:px-12">
          <div>
            <p className="font-editorial text-2xl tracking-[0.25em] text-[#f5dfab]">
              {RESTAURANT_INFO.name}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-white/60">
              {RESTAURANT_INFO.tagline} — {RESTAURANT_INFO.heroLead}
            </p>
            <p className="mt-4 text-[11px] text-[#e7c682]/80">
              Sample restaurant details &amp; demo interactive experience.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-white/70">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#e7c682] uppercase">
              Salon Location &amp; Hours
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#e7c682]" />
              {RESTAURANT_INFO.address}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#e7c682]" />
              {RESTAURANT_INFO.hours}
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-white/70">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#e7c682] uppercase">
              Concierge Desk
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#e7c682]" />
              {RESTAURANT_INFO.phone}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#e7c682]" />
              {RESTAURANT_INFO.email}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
