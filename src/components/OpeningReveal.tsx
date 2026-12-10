"use client";

import React from "react";
import gsap from "gsap";
import { DISHES } from "@/data/dishes";

interface OpeningRevealProps {
  onComplete: () => void;
}

export default function OpeningReveal({ onComplete }: OpeningRevealProps) {
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const emblemRef = React.useRef<HTMLDivElement>(null);
  const lineRef = React.useRef<HTMLDivElement>(null);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Preload all six dish images immediately
    const preloadPromises = DISHES.map(
      (dish) =>
        new Promise<void>((resolve) => {
          const img = new window.Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = dish.image;
        })
    );

    if (prefersReduced) {
      Promise.race([
        Promise.all(preloadPromises),
        new Promise((r) => setTimeout(r, 250)),
      ]).then(() => {
        setDone(true);
        onComplete();
      });
      return;
    }

    let cancelled = false;

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    if (emblemRef.current && lineRef.current) {
      tl.fromTo(
        emblemRef.current,
        { opacity: 0, scale: 0.9, y: 14 },
        { opacity: 1, scale: 1, y: 0, duration: 0.55 }
      ).fromTo(
        lineRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.5 },
        "-=0.25"
      );
    }

    const minWait = new Promise((r) => setTimeout(r, 650));
    const maxWait = new Promise((r) => setTimeout(r, 1500));

    Promise.race([
      Promise.all([Promise.all(preloadPromises), minWait]),
      maxWait,
    ]).then(() => {
      if (cancelled || !overlayRef.current) return;
      gsap.to(overlayRef.current, {
        opacity: 0,
        y: -18,
        duration: 0.65,
        ease: "power3.inOut",
        onComplete: () => {
          if (!cancelled) {
            setDone(true);
            onComplete();
          }
        },
      });
    });

    return () => {
      cancelled = true;
      tl.kill();
    };
  }, [onComplete]);

  if (done) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0d0805] px-6 text-center"
      aria-hidden="true"
    >
      <div ref={emblemRef} className="flex flex-col items-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#e2bc73]/45 bg-[#19100a] shadow-[0_0_45px_rgba(226,188,115,0.2)]">
          <svg
            viewBox="0 0 36 36"
            className="h-8 w-8 text-[#f2d393]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          >
            <circle cx="18" cy="12" r="5" />
            <circle cx="18" cy="24" r="5" />
            <circle cx="12" cy="18" r="5" />
            <circle cx="24" cy="18" r="5" />
          </svg>
        </div>

        <p className="text-[10px] font-semibold tracking-[0.42em] text-[#e7c682]/80 uppercase">
          Fine Dining Salon
        </p>
        <h1 className="font-editorial mt-2 text-4xl tracking-[0.32em] text-[#f7e5bc] sm:text-5xl">
          ROTONDA
        </h1>

        <div
          ref={lineRef}
          className="mt-5 h-[1px] w-40 origin-center bg-gradient-to-r from-transparent via-[#e2bc73] to-transparent"
        />
      </div>
    </div>
  );
}
