"use client";

import React from "react";
import Image from "next/image";
import gsap from "gsap";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  ShoppingBag,
  Eye,
  MoveHorizontal,
  Pause,
  Play,
  Wine,
} from "lucide-react";
import { DISHES, Dish, RESTAURANT_INFO } from "@/data/dishes";

interface RotondaHeroTableProps {
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onInspectDish: (dish: Dish) => void;
  onAddToCart: (dish: Dish, quantity: number) => void;
  requestedTableIndex: { index: number; nonce: number } | null;
}

const STEP_DEG = 360 / DISHES.length; // 60°
const TILT_DEG = 58;
const TILT_RAD = (TILT_DEG * Math.PI) / 180;
const PERSPECTIVE_PX = 1400;

function normalizeIndex(idx: number): number {
  const len = DISHES.length;
  return ((idx % len) + len) % len;
}

export default function RotondaHeroTable({
  activeIndex,
  onActiveIndexChange,
  onInspectDish,
  onAddToCart,
  requestedTableIndex,
}: RotondaHeroTableProps) {
  const activeDish = DISHES[activeIndex];

  const tableStageRef = React.useRef<HTMLDivElement>(null);
  const outerRingRef = React.useRef<HTMLDivElement>(null);
  const plateWrapperRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const textPanelRef = React.useRef<HTMLDivElement>(null);

  // Single continuous rotation state in degrees
  const rotationProxy = React.useRef<{ angle: number }>({ angle: 0 });
  const activeIndexRef = React.useRef<number>(activeIndex);
  const activeTweenRef = React.useRef<gsap.core.Tween | null>(null);
  const tableWidthRef = React.useRef<number>(620);

  // Dragging & inertia tracking
  const dragState = React.useRef<{
    isDragging: boolean;
    pointerId: number | null;
    startX: number;
    lastX: number;
    lastTime: number;
    velocityDegPerSec: number;
    movedDistance: number;
  }>({
    isDragging: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocityDegPerSec: 0,
    movedDistance: 0,
  });

  const [qty, setQty] = React.useState(1);
  const [addedFlash, setAddedFlash] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = React.useState(true);
  const isHoveringRef = React.useRef(false);

  React.useEffect(() => {
    setQty(1);
  }, [activeIndex]);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  /**
   * Computes exact perspective-projected 2D screen positions for all 6 plates
   * along the rotating outer ivory marble ring and updates the ring + plates
   * directly at 60fps from the single `angleDeg` rotation state.
   */
  const applyRotation = React.useCallback(
    (angleDeg: number) => {
      const width = tableWidthRef.current;
      const radius = width * 0.5;
      const trackRadius = radius * 0.725; // Centered on the outer ivory ring

      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `perspective(${PERSPECTIVE_PX}px) rotateX(${TILT_DEG}deg) rotateZ(${angleDeg}deg)`;
      }

      const cosTilt = Math.cos(TILT_RAD);
      const sinTilt = Math.sin(TILT_RAD);

      // Update each plate upright along the tilted circular track
      for (let i = 0; i < DISHES.length; i++) {
        const el = plateWrapperRefs.current[i];
        if (!el) continue;

        const thetaDeg = i * STEP_DEG + angleDeg;
        const thetaRad = (thetaDeg * Math.PI) / 180;

        // CSS rotateZ(+theta) moves (0, +R) clockwise to (-R*sin(theta), +R*cos(theta))
        const xPlane = -trackRadius * Math.sin(thetaRad);
        const yPlane = trackRadius * Math.cos(thetaRad);

        // Exact CSS rotateX(+TILT_DEG) + perspective(PERSPECTIVE_PX) projection
        const yTilted = yPlane * cosTilt;
        const zDepth = yPlane * sinTilt;
        const perspFactor = PERSPECTIVE_PX / (PERSPECTIVE_PX - zDepth);

        const screenX = xPlane * perspFactor;
        const screenY = yTilted * perspFactor;

        // Normalized depth: -1 (back center) to +1 (front center)
        const normalizedDepth = yPlane / trackRadius;
        const plateScale = 0.64 + ((normalizedDepth + 1) / 2) * 0.5; // 0.64 -> 1.14
        const zIndex = Math.round((normalizedDepth + 1) * 100) + 10;

        // Keep inactive dishes appetizing and clearly visible
        const brightness = 0.86 + ((normalizedDepth + 1) / 2) * 0.18;
        const opacity = 0.88 + ((normalizedDepth + 1) / 2) * 0.12;

        el.style.transform = `translate3d(${screenX.toFixed(2)}px, ${screenY.toFixed(2)}px, 0) translate(-50%, -58%) scale(${plateScale.toFixed(4)})`;
        el.style.zIndex = String(zIndex);
        el.style.filter = `brightness(${brightness.toFixed(3)})`;
        el.style.opacity = String(opacity.toFixed(3));
      }

      // Sync active dish index when crossing slot midpoints
      const nearestSlot = Math.round(-angleDeg / STEP_DEG);
      const nextIndex = normalizeIndex(nearestSlot);
      if (nextIndex !== activeIndexRef.current) {
        activeIndexRef.current = nextIndex;
        onActiveIndexChange(nextIndex);
      }
    },
    [onActiveIndexChange]
  );

  // Measure table stage responsively and re-project plates on resize
  React.useEffect(() => {
    const stage = tableStageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0) {
        tableWidthRef.current = rect.width;
        applyRotation(rotationProxy.current.angle);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [applyRotation]);

  // Animate subtle editorial text transition on dish change
  React.useEffect(() => {
    if (!textPanelRef.current || reducedMotion) return;
    gsap.fromTo(
      textPanelRef.current,
      { opacity: 0.35, y: 10 },
      { opacity: 1, y: 0, duration: 0.42, ease: "power2.out", clearProps: "transform" }
    );
  }, [activeIndex, reducedMotion]);

  const snapToAngle = React.useCallback(
    (targetAngle: number, duration = 0.72) => {
      activeTweenRef.current?.kill();
      if (reducedMotion) {
        rotationProxy.current.angle = targetAngle;
        applyRotation(targetAngle);
        return;
      }
      activeTweenRef.current = gsap.to(rotationProxy.current, {
        angle: targetAngle,
        duration,
        ease: "power3.out",
        onUpdate: () => applyRotation(rotationProxy.current.angle),
      });
    },
    [applyRotation, reducedMotion]
  );

  // Rotate shortest path to a specific dish index
  const rotateToIndex = React.useCallback(
    (targetIdx: number) => {
      const currentAngle = rotationProxy.current.angle;
      const desiredMod = -targetIdx * STEP_DEG;
      let delta = ((desiredMod - currentAngle) % 360 + 540) % 360 - 180;
      if (Math.abs(delta) < 0.01) delta = 0;
      snapToAngle(currentAngle + delta, 0.78);
    },
    [snapToAngle]
  );

  // Rotate by +1 (next dish) or -1 (prev dish)
  const stepBy = React.useCallback(
    (direction: 1 | -1) => {
      const currentNearestSlot = Math.round(
        -rotationProxy.current.angle / STEP_DEG
      );
      const nextSlot = currentNearestSlot + direction;
      const targetAngle = -nextSlot * STEP_DEG;
      snapToAngle(targetAngle, 0.68);
    },
    [snapToAngle]
  );

  // Handle external requests (e.g. clicking "On Table" in Menu section)
  React.useEffect(() => {
    if (requestedTableIndex) {
      rotateToIndex(requestedTableIndex.index);
    }
  }, [requestedTableIndex, rotateToIndex]);

  // Auto-rotate the table every 4.5s unless reduced motion is enabled or user is interacting
  React.useEffect(() => {
    if (reducedMotion || !isAutoPlaying) return;
    const timer = window.setInterval(() => {
      if (!isHoveringRef.current && !dragState.current.isDragging && !document.querySelector('[role="dialog"]')) {
        stepBy(1);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isAutoPlaying, stepBy]);

  // Keyboard navigation (Left/Right arrows, Home/End)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === "Home") {
        rotateToIndex(0);
      } else if (e.key === "End") {
        rotateToIndex(DISHES.length - 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [stepBy, rotateToIndex]);

  // Pointer drag + inertia handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    activeTweenRef.current?.kill();

    dragState.current = {
      isDragging: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityDegPerSec: 0,
      movedDistance: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (!state.isDragging || state.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dx = e.clientX - state.lastX;
    const dt = Math.max(8, now - state.lastTime);

    // Map horizontal pointer movement across the front half of the table to rotation degrees
    const sensitivity = 180 / Math.max(280, tableWidthRef.current * 0.72);
    const deltaDeg = -dx * sensitivity;

    rotationProxy.current.angle += deltaDeg;
    applyRotation(rotationProxy.current.angle);

    const instantVelocity = (deltaDeg / dt) * 1000;
    state.velocityDegPerSec = state.velocityDegPerSec * 0.6 + instantVelocity * 0.4;
    state.lastX = e.clientX;
    state.lastTime = now;
    state.movedDistance += Math.abs(dx);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current;
    if (!state.isDragging || state.pointerId !== e.pointerId) return;
    state.isDragging = false;
    state.pointerId = null;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Apply inertia momentum and snap to nearest 60-degree slot
    const projectedCarry = reducedMotion
      ? 0
      : Math.max(-150, Math.min(150, state.velocityDegPerSec * 0.24));
    const projectedAngle = rotationProxy.current.angle + projectedCarry;
    const targetSlot = Math.round(-projectedAngle / STEP_DEG);
    const snappedAngle = -targetSlot * STEP_DEG;

    const inertiaDuration = Math.min(
      0.95,
      Math.max(0.45, Math.abs(snappedAngle - rotationProxy.current.angle) / 140)
    );
    snapToAngle(snappedAngle, inertiaDuration);
  };

  const handleAddClick = () => {
    onAddToCart(activeDish, qty);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1100);
  };

  return (
    <section
      id="home"
      aria-label="Rotonda Interactive Marble Dining Table"
      className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-20 pb-8 sm:pt-24 lg:pt-20"
    >
      {/* Synchronized Ambient Background Layer */}
      <div
        className="pointer-events-none fixed inset-0 -z-20 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 62% 48%, ${activeDish.theme.bgRadial} 0%, ${activeDish.theme.bgSecondary} 44%, ${activeDish.theme.bgBase} 100%)`,
        }}
      />
      {/* Warm Fine-Dining Restaurant Background + Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/images/hero-bg.jpg')",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(22,7,5,0.92) 0%, rgba(28,9,6,0.78) 42%, rgba(18,8,5,0.45) 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-75 transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 52% 42% at 64% 58%, ${activeDish.theme.glowColor} 0%, transparent 72%)`,
        }}
      />

      {/* Oversized Editorial Watermark Typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 right-0 left-0 z-0 flex justify-center overflow-hidden select-none lg:top-24"
      >
        <span className="font-editorial text-[17vw] leading-none font-semibold tracking-[0.06em] whitespace-nowrap text-white/[0.035] uppercase transition-all duration-700 sm:text-[13vw] lg:text-[11vw]">
          {activeDish.id}
        </span>
      </div>

      {/* Main Hero Grid */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-6 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-12">
        {/* Left Editorial Dish Panel */}
        <div
          ref={textPanelRef}
          className="order-2 flex flex-col justify-center lg:order-1 lg:col-span-5"
        >
          {/* Eyebrow */}
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[#d4a853]/60" />
            <span className="text-[11px] font-semibold tracking-[0.32em] text-[#f0d192] uppercase">
              {RESTAURANT_INFO.eyebrow}
            </span>
            <span className="h-px w-8 bg-[#d4a853]/60" />
          </div>

          {/* Brand Title + Script Tagline */}
          <h1 className="font-editorial mt-2 bg-gradient-to-b from-[#fff2cc] via-[#e5b864] to-[#b5812f] bg-clip-text text-5xl leading-[0.98] font-semibold tracking-[0.06em] text-transparent sm:text-6xl xl:text-7xl">
            {RESTAURANT_INFO.name}
          </h1>

          <p className="font-script mt-1 text-3xl text-[#f7d996] sm:text-4xl">
            {RESTAURANT_INFO.tagline}
          </p>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75 sm:text-[15px]">
            {RESTAURANT_INFO.heroLead}
          </p>

          {/* Glassmorphic TODAY'S SPECIAL Card */}
          <div className="mt-6 rounded-2xl border border-[#e2bc73]/25 bg-black/45 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#e5a93b]" />
                    <span className="text-[10px] font-semibold tracking-[0.25em] text-[#f0d192] uppercase">
                      TODAY&apos;S SPECIAL
                    </span>
                  </div>
                  <span className="text-[11px] text-white/55">
                    {activeDish.prepTime} · {activeDish.calories}
                  </span>
                </div>

                <h2 className="font-editorial mt-1.5 text-2xl leading-tight font-medium text-[#fcf7ee] sm:text-3xl">
                  {activeDish.name}
                </h2>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/70 sm:text-sm">
                  {activeDish.shortDescription}
                </p>

                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#f0d192]/85">
                  <Wine className="h-3.5 w-3.5 shrink-0 text-[#e5a93b]" />
                  <span className="truncate">Pairing: {activeDish.pairing}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="font-editorial text-2xl font-semibold text-[#f7d996]">
                    ${activeDish.price.toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={handleAddClick}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f7d996] via-[#e5a93b] to-[#c98a2b] px-5 py-2 text-xs font-semibold tracking-wider text-[#1a0f05] uppercase shadow-md transition hover:brightness-110"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {addedFlash ? "Added!" : "Add to Cart"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onInspectDish(activeDish)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-2 text-[11px] font-medium text-white/85 transition hover:border-[#e2bc73]/60 hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                </div>
              </div>

              {/* Circular Dish Preview */}
              <div className="relative hidden h-28 w-28 shrink-0 overflow-hidden rounded-full border border-[#e2bc73]/40 bg-black/40 p-1.5 shadow-inner sm:block">
                <Image
                  src={activeDish.image}
                  alt={activeDish.name}
                  fill
                  sizes="112px"
                  className="object-contain p-1"
                />
              </div>
            </div>
          </div>

          {/* Pagination Dots + Prev/Next Arrows */}
          <div className="mt-4 flex items-center gap-4">
            <div className="flex items-center gap-2">
              {DISHES.map((dish, i) => (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => rotateToIndex(i)}
                  aria-label={`Select ${dish.name}`}
                  className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? "w-6 bg-[#f0d192]"
                      : "w-2.5 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepBy(-1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/80 transition hover:border-[#f0d192] hover:text-[#f0d192]"
                aria-label="Previous dish"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepBy(1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/80 transition hover:border-[#f0d192] hover:text-[#f0d192]"
                aria-label="Next dish"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/80 transition hover:border-[#f0d192] hover:text-[#f0d192]"
                aria-label={isAutoPlaying ? "Pause auto-rotation" : "Resume auto-rotation"}
                title={isAutoPlaying ? "Pause auto-rotation" : "Resume auto-rotation"}
              >
                {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Hidden original price/qty block replaced by Today's Special card */}
          <div className="hidden">
            <div className="mr-2">
              <span className="block text-[10px] font-semibold tracking-[0.22em] text-white/50 uppercase">
                Course Price
              </span>
              <span className="font-editorial text-4xl font-semibold text-[#f7e5bc]">
                ${activeDish.price.toFixed(2)}
              </span>
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-2 py-1.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition hover:bg-white/10"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-sm font-semibold">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition hover:bg-white/10"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddClick}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f3d89b] via-[#dfb568] to-[#b8893c] px-6 py-3 text-xs font-bold tracking-[0.16em] text-[#1a1007] uppercase shadow-[0_12px_30px_rgba(223,181,104,0.3)] transition hover:brightness-105"
            >
              <ShoppingBag className="h-4 w-4" />
              {addedFlash ? "Added to Order" : "Add to Order"}
            </button>

            <button
              type="button"
              onClick={() => onInspectDish(activeDish)}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e2bc73]/40 bg-black/30 px-4 py-3 text-xs font-semibold tracking-wider text-[#f5dfab] uppercase backdrop-blur-md transition hover:border-[#f0d192] hover:bg-white/5"
            >
              <Eye className="h-3.5 w-3.5" />
              Details
            </button>
          </div>
        </div>

        {/* Right Interactive Luxury Ivory Marble Circular Table */}
        <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-7">
          <div
            ref={tableStageRef}
            onPointerDown={handlePointerDown}
            onMouseEnter={() => { isHoveringRef.current = true; }}
            onMouseLeave={() => { isHoveringRef.current = false; }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            role="region"
            aria-roledescription="interactive rotating dining table"
            aria-label={`Rotating ivory marble table, currently focused on ${activeDish.name}`}
            className="relative aspect-square w-full max-w-[360px] touch-pan-y select-none sm:max-w-[520px] lg:max-w-[660px] xl:max-w-[720px] cursor-grab active:cursor-grabbing"
          >
            {/* Soft Studio Floor Shadow beneath the Circular Table */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-[60%] w-[94%] -translate-x-1/2 -translate-y-[36%] rounded-full blur-2xl"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.38) 55%, transparent 78%)",
              }}
            />

            {/* Beveled Marble Table Rim Thickness / Apron Shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-full w-full -translate-x-1/2 -translate-y-[47.8%]"
              style={{
                transform: `perspective(${PERSPECTIVE_PX}px) rotateX(${TILT_DEG}deg)`,
              }}
            >
              <div
                className="h-full w-full rounded-full"
                style={{
                  background:
                    "linear-gradient(180deg, #b8ad9c 0%, #8f826f 48%, #5e5344 100%)",
                  boxShadow:
                    "0 24px 50px rgba(0,0,0,0.65), inset 0 0 18px rgba(0,0,0,0.3)",
                }}
              />
            </div>

            {/* Fluted Golden Pedestal & Glowing Base Rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[62%] left-1/2 flex -translate-x-1/2 flex-col items-center"
            >
              {/* Pedestal Column */}
              <div
                className="h-24 w-36 rounded-b-xl border-x border-b border-[#f7d996]/40 shadow-[0_18px_40px_rgba(0,0,0,0.8)] sm:h-28 sm:w-44"
                style={{
                  background:
                    "repeating-linear-gradient(90deg, #5c3d12 0px, #d9ab57 6px, #fff0c2 9px, #8c5f1e 12px, #5c3d12 16px)",
                }}
              />
              {/* Pedestal Base Collar */}
              <div
                className="-mt-2 h-5 w-48 rounded-full border border-[#ffe8ad]/50 shadow-[0_10px_30px_rgba(229,169,59,0.35)] sm:w-56"
                style={{
                  background:
                    "linear-gradient(180deg, #fce7b2 0%, #c89238 55%, #5c3d12 100%)",
                }}
              />
              {/* Glowing Floor Orbital Rings */}
              <div className="-mt-2 h-10 w-64 rounded-full border border-[#f7d996]/45 shadow-[0_0_28px_rgba(229,169,59,0.45)] sm:w-72" />
              <div className="-mt-8 h-12 w-80 rounded-full border border-[#f7d996]/20 sm:w-96" />
            </div>

            {/* VISIBLY ROTATING OUTER IVORY MARBLE RING */}
            <div
              ref={outerRingRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-full w-full -translate-x-1/2 -translate-y-1/2 will-change-transform"
              style={{
                transform: `perspective(${PERSPECTIVE_PX}px) rotateX(${TILT_DEG}deg) rotateZ(0deg)`,
              }}
            >
              <svg
                viewBox="0 0 800 800"
                className="h-full w-full overflow-visible drop-shadow-[0_10px_28px_rgba(0,0,0,0.38)]"
              >
                <defs>
                  {/* Pearl-White / Ivory Calacatta Marble Texture */}
                  <radialGradient id="ivoryRingGrad" cx="46%" cy="40%" r="62%">
                    <stop offset="0%" stopColor="#fdfbf7" />
                    <stop offset="48%" stopColor="#f4efe5" />
                    <stop offset="82%" stopColor="#e8dfd0" />
                    <stop offset="100%" stopColor="#d7cbb7" />
                  </radialGradient>

                  <linearGradient id="goldTrimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff4d2" />
                    <stop offset="28%" stopColor="#e2bc73" />
                    <stop offset="55%" stopColor="#a77d3b" />
                    <stop offset="80%" stopColor="#f2d694" />
                    <stop offset="100%" stopColor="#b58940" />
                  </linearGradient>

                  <filter id="marbleVeinFilter" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.014 0.024"
                      numOctaves="4"
                      seed="11"
                      result="noise"
                    />
                    <feColorMatrix
                      type="matrix"
                      values="0 0 0 0 0.65
                              0 0 0 0 0.58
                              0 0 0 0 0.49
                              0 0 0 0.14 0"
                      in="noise"
                      result="veinTint"
                    />
                    <feComposite in="veinTint" in2="SourceGraphic" operator="atop" />
                  </filter>

                  <mask id="outerRingCutout">
                    <rect width="800" height="800" fill="black" />
                    <circle cx="400" cy="400" r="396" fill="white" />
                    <circle cx="400" cy="400" r="186" fill="black" />
                  </mask>
                </defs>

                {/* Rotating Ivory Marble Annulus */}
                <g mask="url(#outerRingCutout)">
                  <circle cx="400" cy="400" r="396" fill="url(#ivoryRingGrad)" />
                  {/* Subtle Procedural Marble Veining on the Rotating Ring */}
                  <circle
                    cx="400"
                    cy="400"
                    r="396"
                    fill="#dfd4c1"
                    opacity="0.72"
                    filter="url(#marbleVeinFilter)"
                  />
                  {/* Delicate diagonal hand-veined marble strokes that clearly show rotation */}
                  <path
                    d="M 80 260 Q 240 210 380 310 T 720 490"
                    fill="none"
                    stroke="rgba(164, 146, 121, 0.24)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 140 610 Q 320 510 510 560 T 740 310"
                    fill="none"
                    stroke="rgba(176, 152, 114, 0.22)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 220 90 Q 390 190 540 120 T 680 620"
                    fill="none"
                    stroke="rgba(155, 138, 115, 0.18)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>

                {/* Thin Champagne-Gold Outer Rim */}
                <circle
                  cx="400"
                  cy="400"
                  r="394"
                  fill="none"
                  stroke="url(#goldTrimGrad)"
                  strokeWidth="5.5"
                />
                <circle
                  cx="400"
                  cy="400"
                  r="384"
                  fill="none"
                  stroke="rgba(181, 137, 64, 0.28)"
                  strokeWidth="1"
                />

                {/* Recessed Track Groove & 6 Champagne-Gold Plate Coaster Inlays */}
                <circle
                  cx="400"
                  cy="400"
                  r="290"
                  fill="none"
                  stroke="rgba(181, 137, 64, 0.22)"
                  strokeWidth="1.25"
                  strokeDasharray="6 10"
                />

                {DISHES.map((dish, i) => {
                  const rad = ((i * STEP_DEG) * Math.PI) / 180;
                  // Match CSS rotateZ(+theta) coordinate convention: x = -r*sin, y = +r*cos
                  const cx = 400 - 290 * Math.sin(rad);
                  const cy = 400 + 290 * Math.cos(rad);
                  const tickX1 = 400 - 372 * Math.sin(rad);
                  const tickY1 = 400 + 372 * Math.cos(rad);
                  const tickX2 = 400 - 384 * Math.sin(rad);
                  const tickY2 = 400 + 384 * Math.cos(rad);

                  return (
                    <g key={dish.id}>
                      {/* Fine Gold Rim Tick */}
                      <line
                        x1={tickX1}
                        y1={tickY1}
                        x2={tickX2}
                        y2={tickY2}
                        stroke="url(#goldTrimGrad)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      {/* Champagne-Gold Recessed Plate Coaster Ring */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r="72"
                        fill="rgba(255, 250, 240, 0.35)"
                        stroke="url(#goldTrimGrad)"
                        strokeWidth="2.2"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r="62"
                        fill="none"
                        stroke="rgba(181, 137, 64, 0.3)"
                        strokeWidth="1"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* STATIONARY CENTER IVORY MARBLE ISLAND */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-full w-full -translate-x-1/2 -translate-y-1/2"
              style={{
                transform: `perspective(${PERSPECTIVE_PX}px) rotateX(${TILT_DEG}deg)`,
              }}
            >
              <svg viewBox="0 0 800 800" className="h-full w-full overflow-visible">
                <defs>
                  <radialGradient id="centerIslandGrad" cx="44%" cy="38%" r="60%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#f5efe4" />
                    <stop offset="100%" stopColor="#e3d8c6" />
                  </radialGradient>
                </defs>

                {/* Shadow Gap Separating Stationary Island from Rotating Outer Ring */}
                <circle
                  cx="400"
                  cy="400"
                  r="186"
                  fill="none"
                  stroke="rgba(42, 30, 18, 0.42)"
                  strokeWidth="6"
                />

                {/* Stationary Ivory Marble Disc */}
                <circle
                  cx="400"
                  cy="400"
                  r="182"
                  fill="url(#centerIslandGrad)"
                />
                <circle
                  cx="400"
                  cy="400"
                  r="182"
                  fill="#ded2be"
                  opacity="0.55"
                  filter="url(#marbleVeinFilter)"
                />

                {/* Subtle Champagne-Gold Inner Trim */}
                <circle
                  cx="400"
                  cy="400"
                  r="182"
                  fill="none"
                  stroke="url(#goldTrimGrad)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="400"
                  cy="400"
                  r="168"
                  fill="none"
                  stroke="rgba(181, 137, 64, 0.28)"
                  strokeWidth="1.2"
                />

                {/* Subtle Engraved Rotonda Center Medallion */}
                <g
                  transform="translate(400 400)"
                  stroke="rgba(176, 136, 68, 0.48)"
                  fill="none"
                  strokeWidth="1.8"
                >
                  <circle cx="0" cy="-14" r="11" />
                  <circle cx="0" cy="14" r="11" />
                  <circle cx="-14" cy="0" r="11" />
                  <circle cx="14" cy="0" r="11" />
                </g>
                <text
                  x="400"
                  y="454"
                  textAnchor="middle"
                  fill="rgba(145, 108, 48, 0.68)"
                  fontSize="16"
                  letterSpacing="8"
                  fontFamily="serif"
                >
                  ROTONDA
                </text>
              </svg>
            </div>

            {/* 6 UPRIGHT DISH PLATES ORBITING THE ROTATING RING */}
            {DISHES.map((dish, i) => {
              const isActive = i === activeIndex;
              return (
                <div
                  key={dish.id}
                  ref={(el) => {
                    plateWrapperRefs.current[i] = el;
                  }}
                  className="absolute top-1/2 left-1/2 h-[31%] w-[31%] will-change-transform"
                >
                  {/* Realistic Contact Shadow directly beneath the plate on the marble */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[10%] bottom-[5%] left-[10%] h-[22%] rounded-full blur-md transition-opacity duration-300"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(22, 14, 8, 0.62) 0%, rgba(22, 14, 8, 0.22) 55%, transparent 78%)",
                      opacity: isActive ? 0.95 : 0.72,
                    }}
                  />

                  {/* Active Front-Center Subtle Accent Halo */}
                  {isActive && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2 rounded-full blur-xl transition-opacity duration-500"
                      style={{
                        backgroundColor: dish.theme.glowColor,
                        opacity: 0.42,
                      }}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (dragState.current.movedDistance > 8) return;
                      if (isActive) {
                        onInspectDish(dish);
                      } else {
                        rotateToIndex(i);
                      }
                    }}
                    className="group relative h-full w-full cursor-pointer focus:outline-none"
                    aria-label={
                      isActive
                        ? `${dish.name} (Front center) — Click to view dish details`
                        : `Rotate ${dish.name} to front center`
                    }
                  >
                    <Image
                      src={dish.image}
                      alt={dish.name}
                      fill
                      priority
                      sizes="(max-width: 640px) 130px, (max-width: 1024px) 180px, 240px"
                      draggable={false}
                      className="pointer-events-none object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Interactive Table Controls Bar */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 sm:mt-4">
            <button
              type="button"
              onClick={() => stepBy(-1)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e2bc73]/40 bg-black/35 text-[#f7e5bc] backdrop-blur-md transition hover:border-[#f0d192] hover:bg-[#e2bc73]/20"
              aria-label="Spin table counter-clockwise to previous dish"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* Dish Selector Pills */}
            <div
              className="flex items-center gap-1.5 rounded-full border border-white/12 bg-black/35 px-2.5 py-1.5 backdrop-blur-md"
              role="tablist"
              aria-label="Select signature dish on marble table"
            >
              {DISHES.map((dish, i) => {
                const isSelected = i === activeIndex;
                return (
                  <button
                    key={dish.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => rotateToIndex(i)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider uppercase transition-all duration-300 ${
                      isSelected
                        ? "text-[#191007] shadow-sm"
                        : "text-white/65 hover:text-white"
                    }`}
                    style={
                      isSelected
                        ? {
                            background: `linear-gradient(135deg, #fff1c9, ${dish.theme.accent})`,
                          }
                        : undefined
                    }
                  >
                    <span className="hidden sm:inline">{dish.id}</span>
                    <span className="sm:hidden">{i + 1}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => stepBy(1)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e2bc73]/40 bg-black/35 text-[#f7e5bc] backdrop-blur-md transition hover:border-[#f0d192] hover:bg-[#e2bc73]/20"
              aria-label="Spin table clockwise to next dish"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] tracking-[0.18em] text-white/45 uppercase">
            <MoveHorizontal className="h-3.5 w-3.5 text-[#e7c682]" />
            Drag, swipe, click any plate, or use arrow keys
          </p>
        </div>
      </div>

      {/* Bottom Feature Strip & Explore Menu CTA */}
      <div className="relative z-10 mx-auto mt-4 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 pt-4 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center gap-6 text-xs text-white/80 sm:text-sm">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e5a93b]" />
            Premium Cuisine
          </span>
          <span className="hidden h-4 w-px bg-white/20 sm:inline-block" />
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e5a93b]" />
            Luxury Ambience
          </span>
          <span className="hidden h-4 w-px bg-white/20 sm:inline-block" />
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e5a93b]" />
            Fresh Ingredients
          </span>
        </div>

        <a
          href="#menu"
          className="inline-flex items-center gap-2 rounded-full border border-[#e2bc73]/45 bg-black/40 px-5 py-2 text-xs font-medium tracking-wider text-[#f7e5bc] backdrop-blur-md transition hover:border-[#f0d192] hover:bg-[#e2bc73]/15"
        >
          Explore Menu
          <ChevronRight className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
