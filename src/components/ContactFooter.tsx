"use client";

import React from "react";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { RESTAURANT_INFO } from "@/data/dishes";

export default function ContactFooter() {
  return (
    <footer
      id="contact"
      className="border-t border-white/10 bg-[#090504] py-16 text-white/75"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <span className="font-editorial text-2xl tracking-[0.28em] text-[#f5dfab]">
              {RESTAURANT_INFO.name}
            </span>
            <p className="font-script mt-1 text-2xl text-[#e7c682]">
              {RESTAURANT_INFO.tagline}
            </p>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-white/55">
              Sample luxury restaurant showcase. All prices, reservations, and
              checkout flows are editable demo placeholders.
            </p>
          </div>

          <div className="grid gap-4 text-xs sm:grid-cols-2 md:col-span-7">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e2bc73]" />
              <div>
                <p className="font-semibold tracking-wider text-white/90 uppercase">
                  Location
                </p>
                <p className="mt-1 text-white/60">{RESTAURANT_INFO.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#e2bc73]" />
              <div>
                <p className="font-semibold tracking-wider text-white/90 uppercase">
                  Dining Hours
                </p>
                <p className="mt-1 text-white/60">{RESTAURANT_INFO.hours}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#e2bc73]" />
              <div>
                <p className="font-semibold tracking-wider text-white/90 uppercase">
                  Concierge
                </p>
                <p className="mt-1 text-white/60">{RESTAURANT_INFO.phone}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#e2bc73]" />
              <div>
                <p className="font-semibold tracking-wider text-white/90 uppercase">
                  Inquiries
                </p>
                <p className="mt-1 text-white/60">{RESTAURANT_INFO.email}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-white/40">
          <span>© {new Date().getFullYear()} Rotonda Fine Dining Showcase.</span>
          <span>Demo Ordering &amp; Reservation Experience</span>
        </div>
      </div>
    </footer>
  );
}
