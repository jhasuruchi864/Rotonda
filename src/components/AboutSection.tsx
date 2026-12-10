"use client";

import React from "react";
import { Compass, Sparkles, Wine } from "lucide-react";
import { RESTAURANT_INFO } from "@/data/dishes";

export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative z-10 mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-12"
    >
      <div className="glass-panel overflow-hidden rounded-[32px] p-8 sm:p-12 lg:p-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.32em] text-[#e7c682] uppercase">
              The Architecture of Dining
            </p>
            <h2 className="font-editorial mt-3 text-4xl font-medium tracking-tight text-[#faf2e3] sm:text-5xl">
              An Ivory Marble Ring Built for Shared Discovery
            </h2>
            <p className="mt-5 text-base leading-relaxed text-white/75">
              {RESTAURANT_INFO.chefNote}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/60">
              Inspired by classic European rotunda salons and modern culinary
              theater, our centerpiece table pairs a stationary hand-honed
              Calacatta ivory island with a whisper-quiet champagne-gold outer
              ring. Guests guide the evening at their own pace—bringing each
              course forward as the room’s lighting shifts to match its aroma
              and palette.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <div className="flex items-center gap-3">
                <Compass className="h-5 w-5 text-[#e7c682]" />
                <h3 className="font-editorial text-xl text-[#f7e5bc]">
                  Hand-Turned Ivory Ring
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/65">
                Balanced 360° circular track with recessed champagne-brass
                inlays and soft acoustic dampening.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[#e7c682]" />
                <h3 className="font-editorial text-xl text-[#f7e5bc]">
                  Peak-Temperature Service
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/65">
                Six distinct culinary traditions—from wood-fired sourdough to
                dum saffron biryani—plated on heated porcelain.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <div className="flex items-center gap-3">
                <Wine className="h-5 w-5 text-[#e7c682]" />
                <h3 className="font-editorial text-xl text-[#f7e5bc]">
                  Paired Cellar &amp; Spirits
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/65">
                Sommelier-selected vintages and botanical zero-proof pairings
                tailored to every turn of the table.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
