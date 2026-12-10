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
  Sparkles,
  Award,
  Leaf,
  Gem,
  Info,
} from "lucide-react";
import { DISHES, Dish, RESTAURANT_INFO } from "@/data/dishes";
import { CartItem } from "./CartDrawer";

interface RotondaHeroProps {
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  cartItems: CartItem[];
  onAddToCart: (dish: Dish) => void;
  onUpdateQty: (dishId: Dish["id"], delta: number) => void;
  onInspectDish: (dish: Dish) => void;
  externalTargetIndex: number | null;
  onExternalTargetHandled: () => void;
}

const STEP_DEG = 60; // 360 / 6 dishes
const TILT_DEG = 60;
const TILT_RAD = (TILT_DEG * Math.PI) / 180;

function normalizeIndexFromAngle(angleDeg: number): number {
  const raw = Math.round(-angleDeg / STEP_DEG);
  return ((raw % DISHES.length) + DISHES.length) % DISHES.length;
}

export default function RotondaHero({
  activeIndex,
  onActiveIndexChange,
  cartItems,
  onAddToCart,
  onUpdateQty,
  onInspectDish,
  externalTargetIndex,
  onExternalTargetHandled,
}: RotondaHeroProps) {
  const heroRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const plateRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const shadowRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const angleObj = React.useRef<{ value: number }>({ value: 0 });
  const tweenRef = React.useRef<gsap.core.Tween | null>(null);
  const activeIndexRef = React.useRef<number>(activeIndex);
  const reducedMotionRef = React.useRef<boolean>(false);

  const [stageSize, setStageSize] = React.useState<number>(580);
  const [isDragging, setIsDragging] = React.useState<boolean>(false);

  // Drag tracking
  const dragState = React.useRef<{
    active: boolean;
    startX: number;
    startAngle: number;
    lastX: number;
    lastTime: number;
    velocityDegPerMs: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startAngle: 0,
    lastX: 0,
    lastTime: 0,
    velocityDegPerMs: 0,
    moved: false,
  });

  const activeDish = DISHES[activeIndex];
  const cartItem = cartItems.find((item) => item.dish.id === activeDish.id);

  // Keep activeIndexRef synced
  React.useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Measure responsive stage width
  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setStageSize(Math.min(650, Math.max(300, w)));
      }
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reduced motion check
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const listener = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  // Apply single rotation state to marble ring + all 6 plates
  const applyRotation = React.useCallback(
    (angleDeg: number) => {
      const perspDist = stageSize * 1.65;
      const orbitR = stageSize * 0.355;

      if (ringRef.current) {
        ringRef.current.style.transform = `perspective(${perspDist}px) rotateX(${TILT_DEG}deg) rotateZ(${angleDeg}deg)`;
      }

      DISHES.forEach((dish, i) => {
        const thetaDeg = i * STEP_DEG + angleDeg;
        const thetaRad = (thetaDeg * Math.PI) / 180;

        const tx = orbitR * Math.sin(thetaRad);
        const ty = orbitR * Math.cos(thetaRad);
        const yTilt = ty * Math.cos(TILT_RAD);
        const zDepth = ty * Math.sin(TILT_RAD);

        const persp = perspDist / (perspDist - zDepth);
        const screenX = tx * persp;
        const screenY = yTilt * persp;

        const frontCos = Math.cos(thetaRad);
        const focusBoost = Math.pow(Math.max(0, frontCos), 2.2);
        const plateScale = persp * (0.78 + 0.38 * focusBoost);
        const depthZ = Math.round(500 + zDepth * 2);

        const btn = plateRefs.current[i];
        if (btn) {
          btn.style.transform = `translate3d(${screenX}px, ${screenY}px, 0) translate(-50%, -50%) scale(${plateScale})`;
          btn.style.zIndex = String(depthZ);
          btn.style.filter =
            frontCos < -0.25
              ? `brightness(${0.84 + (frontCos + 1) * 0.16})`
              : "brightness(1)";
        }

        const shadow = shadowRefs.current[i];
        if (shadow) {
          const shadowOpacity = 0.45 + 0.3 * Math.max(0, frontCos);
          shadow.style.opacity = String(shadowOpacity);
        }
      });

      const nextIdx = normalizeIndexFromAngle(angleDeg);
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        onActiveIndexChange(nextIdx);
      }
    },
    [stageSize, onActiveIndexChange]
  );

  // Re-apply geometry on stage resize
  React.useEffect(() => {
    applyRotation(angleObj.current.value);
  }, [applyRotation]);

  // Cinematic opening reveal
  React.useEffect(() => {
    if (reducedMotionRef.current || !heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 22,
        opacity: 0,
        duration: 0.85,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  // Rotate smoothly to an arbitrary target angle
  const animateToAngle = React.useCallback(
    (targetAngle: number, duration = 0.85) => {
      tweenRef.current?.kill();

      if (reducedMotionRef.current) {
        angleObj.current.value = targetAngle;
        applyRotation(targetAngle);
        return;
      }

      tweenRef.current = gsap.to(angleObj.current, {
        value: targetAngle,
        duration,
        ease: "power3.out",
        onUpdate: () => applyRotation(angleObj.current.value),
      });
    },
    [applyRotation]
  );

  // Shortest circular path to dish index
  const rotateToDish = React.useCallback(
    (targetIndex: number) => {
      const current = angleObj.current.value;
      const desiredMod = -targetIndex * STEP_DEG;
      let diff = ((desiredMod - current) % 360 + 540) % 360 - 180;
      if (diff === -180) diff = 180;
      animateToAngle(current + diff, 0.85);
    },
    [animateToAngle]
  );

  const stepRing = React.useCallback(
    (direction: 1 | -1) => {
      const currentSnap = Math.round(angleObj.current.value / STEP_DEG) * STEP_DEG;
      animateToAngle(currentSnap + direction * STEP_DEG, 0.72);
    },
    [animateToAngle]
  );

  // Handle external dish focus (from Menu section)
  React.useEffect(() => {
    if (externalTargetIndex !== null) {
      rotateToDish(externalTargetIndex);
      onExternalTargetHandled();
    }
  }, [externalTargetIndex, rotateToDish, onExternalTargetHandled]);

  // Keyboard navigation
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepRing(1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepRing(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepRing]);

  // Pointer drag + inertia
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-plate-btn]")) {
      // Allow drag if user drags across a plate, or click if stationary
    }
    tweenRef.current?.kill();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      active: true,
      startX: e.clientX,
      startAngle: angleObj.current.value,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityDegPerMs: 0,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) dragState.current.moved = true;

    // Dragging right rotates front plates right (counter-clockwise / positive angle)
    const sensitivity = stageSize < 420 ? 0.42 : 0.28;
    const nextAngle = dragState.current.startAngle + dx * sensitivity;

    const now = performance.now();
    const dt = Math.max(8, now - dragState.current.lastTime);
    const stepDx = e.clientX - dragState.current.lastX;
    const instVel = (stepDx * sensitivity) / dt;
    dragState.current.velocityDegPerMs =
      dragState.current.velocityDegPerMs * 0.65 + instVel * 0.35;
    dragState.current.lastX = e.clientX;
    dragState.current.lastTime = now;

    angleObj.current.value = nextAngle;
    applyRotation(nextAngle);
  };

  const handlePointerUp = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setIsDragging(false);

    if (!dragState.current.moved) return;

    const momentum = reducedMotionRef.current
      ? 0
      : Math.max(-140, Math.min(140, dragState.current.velocityDegPerMs * 240));
    const projected = angleObj.current.value + momentum;
    const snapped = Math.round(projected / STEP_DEG) * STEP_DEG;
    animateToAngle(snapped, 0.85);
  };

  const tableDiameter = stageSize * 0.94;
  const stageHeight = Math.round(stageSize * 0.68);
  const plateBaseSize = Math.round(stageSize * 0.25);
  const perspDist = stageSize * 1.65;

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-20 pb-8 transition-colors duration-700"
      style={{
        background: `radial-gradient(ellipse 75% 65% at 72% 46%, ${activeDish.theme.bgRadial} 0%, ${activeDish.theme.bgSecondary} 44%, ${activeDish.theme.bgBase} 100%)`,
      }}
    >
      {/* Synchronized Ambient Studio Glow & Subtle Vignette */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at 22% 58%, ${activeDish.theme.glowColor} 0%, transparent 46%)`,
          opacity: 0.45,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,0.58) 100%)",
        }}
      />

      {/* Main Content Grid */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-12">
        {/* LEFT COLUMN — Editorial Typography & Synchronized Spotlight Card */}
        <div className="order-2 flex flex-col items-start lg:order-1 lg:col-span-5">
          {/* Eyebrow */}
          <div className="hero-reveal flex items-center gap-3">
            <span className="h-[1px] w-7 bg-[#e2bc73]/60" />
            <span className="text-[11px] font-semibold tracking-[0.34em] text-[#e7c682] uppercase">
              {RESTAURANT_INFO.eyebrow}
            </span>
            <span className="h-[1px] w-7 bg-[#e2bc73]/60" />
          </div>

          {/* Oversized Brand Title */}
          <h1 className="hero-reveal font-editorial text-champagne-gradient mt-2 text-5xl leading-[0.95] font-semibold tracking-[0.08em] sm:text-6xl xl:text-7xl">
            {RESTAURANT_INFO.name}
          </h1>

          {/* Script Tagline */}
          <p className="hero-reveal font-script mt-1 text-3xl text-[#f7e2b2] sm:text-4xl">
            {RESTAURANT_INFO.tagline}
          </p>

          <p className="hero-reveal mt-2.5 max-w-md text-sm leading-relaxed text-white/75">
            {RESTAURANT_INFO.heroLead}
          </p>

          {/* Synchronized Today's Special / Active Dish Spotlight Card */}
          <div className="hero-reveal glass-panel mt-6 w-full max-w-[490px] rounded-3xl p-5 sm:p-6 transition-all duration-500">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2 w-2 rounded-full transition-colors duration-500"
                    style={{ backgroundColor: activeDish.theme.accent }}
                  />
                  <span className="text-[10px] font-semibold tracking-[0.26em] text-[#e7c682] uppercase">
                    On Center Stage · {activeDish.category}
                  </span>
                </div>

                <h2 className="font-editorial mt-2 text-2xl leading-tight text-[#fff5df] sm:text-[28px]">
                  {activeDish.name}
                </h2>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/70">
                  {activeDish.shortDescription}
                </p>

                {/* Key Ingredient Pills */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeDish.ingredients.slice(0, 3).map((ing) => (
                    <span
                      key={ing}
                      className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] text-white/80"
                    >
                      {ing}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => onInspectDish(activeDish)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e2bc73]/30 bg-[#e2bc73]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#f5dfab] transition hover:bg-[#e2bc73]/20"
                  >
                    <Info className="h-2.5 w-2.5" /> Details
                  </button>
                </div>
              </div>

              {/* Miniature Circular Dish Preview */}
              <button
                type="button"
                onClick={() => onInspectDish(activeDish)}
                className="relative hidden h-24 w-24 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#e2bc73]/40 bg-black/30 p-1 shadow-[0_0_25px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-105 sm:flex"
                aria-label={`Inspect ${activeDish.name}`}
              >
                <Image
                  src={activeDish.image}
                  alt={activeDish.name}
                  fill
                  sizes="96px"
                  className="object-contain p-1"
                />
              </button>
            </div>

            {/* Price & Order Action Row */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <span className="block text-[10px] tracking-[0.2em] text-white/45 uppercase">
                  Sample Price
                </span>
                <span className="font-editorial text-2xl font-semibold text-[#f8e7c2] sm:text-3xl">
                  ${activeDish.price.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {cartItem ? (
                  <div className="flex items-center gap-1.5 rounded-full border border-[#e2bc73]/55 bg-[#1d130c]/90 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(activeDish.id, -1)}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                      aria-label={`Remove one ${activeDish.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[26px] text-center text-xs font-bold text-[#f7e2b2]">
                      {cartItem.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(activeDish.id, 1)}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#e2bc73] text-[#1a1007] transition hover:bg-[#f2d493]"
                      aria-label={`Add one more ${activeDish.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddToCart(activeDish)}
                    className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#f4da9e] via-[#e0b669] to-[#b98b3e] px-5 py-2.5 text-xs font-bold tracking-wider text-[#1a1007] uppercase shadow-[0_10px_28px_rgba(224,182,105,0.28)] transition hover:brightness-105"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add to Order
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ring Navigation Controls (Dots + Arrows + Gesture Hint) */}
          <div className="hero-reveal mt-5 flex flex-wrap items-center gap-5">
            {/* Dish Dots */}
            <div className="flex items-center gap-2" role="tablist" aria-label="Select dish">
              {DISHES.map((dish, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={dish.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Spin to ${dish.name}`}
                    onClick={() => rotateToDish(idx)}
                    className={`h-2.5 cursor-pointer rounded-full transition-all duration-300 ${
                      selected ? "w-7" : "w-2.5 bg-white/25 hover:bg-white/50"
                    }`}
                    style={
                      selected
                        ? { backgroundColor: activeDish.theme.accent }
                        : undefined
                    }
                  />
                );
              })}
            </div>

            {/* Arrow Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepRing(1)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/30 text-white/80 backdrop-blur-md transition hover:border-[#e2bc73] hover:text-[#f7e2b2]"
                aria-label="Spin table left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepRing(-1)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/30 text-white/80 backdrop-blur-md transition hover:border-[#e2bc73] hover:text-[#f7e2b2]"
                aria-label="Spin table right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <span className="text-[11px] tracking-wider text-white/50">
              Drag table or press ← →
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN — Interactive 3D Luxury Ivory Marble Circular Dining Table */}
        <div className="hero-reveal order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-7">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ height: `${stageHeight}px`, touchAction: "pan-y" }}
            className={`relative flex w-full max-w-[660px] select-none items-center justify-center ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
            aria-label="Interactive rotating dining table. Drag horizontally or use arrow buttons to select a dish."
          >
            {/* Floor Ambient Ring & Fluted Champagne-Gold Pedestal Base */}
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2"
              style={{
                top: `${stageHeight * 0.56}px`,
                width: `${tableDiameter * 0.44}px`,
                height: `${tableDiameter * 0.34}px`,
                zIndex: 1,
              }}
            >
              {/* Concentric floor light halo */}
              <div
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#e7c682]/35"
                style={{
                  width: `${tableDiameter * 0.52}px`,
                  height: `${tableDiameter * 0.14}px`,
                  boxShadow: `0 0 40px ${activeDish.theme.glowColor}`,
                }}
              />
              {/* Pedestal circular foot */}
              <div
                className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[50%] border border-[#f2d699]/60"
                style={{
                  width: `${tableDiameter * 0.34}px`,
                  height: `${tableDiameter * 0.10}px`,
                  background:
                    "linear-gradient(90deg, #6d4f22 0%, #e7c682 28%, #fff1c9 50%, #c89b4f 75%, #5b4019 100%)",
                  boxShadow: "0 14px 36px rgba(0,0,0,0.8)",
                }}
              />
              {/* Fluted Gold Column */}
              <div
                className="absolute bottom-[5%] left-1/2 -translate-x-1/2 rounded-b-2xl border-x border-[#e7c682]/40"
                style={{
                  width: `${tableDiameter * 0.24}px`,
                  height: `${tableDiameter * 0.28}px`,
                  background:
                    "repeating-linear-gradient(90deg, #745524 0px, #d8b065 6px, #fff2cc 11px, #987132 16px, #60441a 21px)",
                  boxShadow:
                    "inset 0 24px 26px rgba(0,0,0,0.65), 0 18px 34px rgba(0,0,0,0.7)",
                }}
              />
            </div>

            {/* 3D Table Outer Bevel / Champagne-Gold Rim Thickness */}
            <div
              className="pointer-events-none absolute top-1/2 left-1/2"
              style={{
                width: `${tableDiameter}px`,
                height: `${tableDiameter}px`,
                transform: `translate(-50%, calc(-50% + ${Math.round(
                  stageSize * 0.022
                )}px)) perspective(${perspDist}px) rotateX(${TILT_DEG}deg)`,
                borderRadius: "9999px",
                background:
                  "linear-gradient(90deg, #7c5b28 0%, #e3be76 24%, #fff3d1 50%, #c69a4f 78%, #6e4f21 100%)",
                boxShadow:
                  "0 36px 75px rgba(0,0,0,0.85), 0 0 50px rgba(226,188,115,0.18)",
                zIndex: 10,
              }}
            />

            {/* VISIBLY ROTATING OUTER IVORY MARBLE RING */}
            <div
              ref={ringRef}
              className="pointer-events-none absolute top-1/2 left-1/2 overflow-hidden rounded-full"
              style={{
                width: `${tableDiameter}px`,
                height: `${tableDiameter}px`,
                marginLeft: `-${tableDiameter / 2}px`,
                marginTop: `-${tableDiameter / 2}px`,
                transform: `perspective(${perspDist}px) rotateX(${TILT_DEG}deg) rotateZ(0deg)`,
                backgroundColor: "#f7f3eb",
                backgroundImage: "url('/images/marble.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                border: "5px solid #e2bc73",
                boxShadow:
                  "inset 0 0 28px rgba(155, 115, 52, 0.28), inset 0 2px 14px rgba(255,255,255,0.85)",
                zIndex: 20,
              }}
            >
              {/* Soft ivory luminance overlay so marble always reads pearl-ivory */}
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 38% 30%, rgba(255,255,255,0.42) 0%, rgba(246,240,228,0.18) 55%, rgba(190,170,140,0.22) 100%)",
                }}
              />

              {/* Subtle Champagne-Gold Radial Inlay Hairlines (makes rotation physically unmistakable) */}
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <div
                  key={deg}
                  className="absolute top-1/2 left-1/2 h-[1px] origin-left"
                  style={{
                    width: "49%",
                    transform: `rotate(${deg + 30}deg)`,
                    background:
                      "linear-gradient(90deg, transparent 42%, rgba(196,154,82,0.45) 55%, rgba(214,172,99,0.28) 92%, transparent 100%)",
                  }}
                />
              ))}

              {/* Subtle gold track ring marking plate path */}
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#cfa458]/30"
                style={{ width: "75%", height: "75%" }}
              />
            </div>

            {/* STATIONARY CENTRAL IVORY MARBLE MEDALLION */}
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 overflow-hidden rounded-full"
              style={{
                width: `${tableDiameter * 0.42}px`,
                height: `${tableDiameter * 0.42}px`,
                marginLeft: `-${(tableDiameter * 0.42) / 2}px`,
                marginTop: `-${(tableDiameter * 0.42) / 2}px`,
                transform: `perspective(${perspDist}px) rotateX(${TILT_DEG}deg)`,
                backgroundColor: "#faf7f0",
                backgroundImage: "url('/images/marble.jpg')",
                backgroundSize: "145%",
                backgroundPosition: "center",
                border: "3px solid #dfb76d",
                boxShadow:
                  "0 12px 26px rgba(45, 28, 12, 0.28), inset 0 2px 10px rgba(255,255,255,0.9), inset 0 0 18px rgba(180,145,88,0.25)",
                zIndex: 500,
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 40% 35%, rgba(255,255,255,0.45) 0%, rgba(244,237,225,0.22) 100%)",
                }}
              >
                <div className="flex flex-col items-center justify-center opacity-55">
                  <span className="font-editorial text-[11px] tracking-[0.34em] text-[#8b6930] uppercase">
                    Rotonda
                  </span>
                </div>
              </div>
            </div>

            {/* SIX PLATES TRAVELING ON THE CIRCULAR RING (ALWAYS UPRIGHT) */}
            {DISHES.map((dish, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={dish.id}
                  ref={(el) => {
                    plateRefs.current[idx] = el;
                  }}
                  data-plate-btn="true"
                  type="button"
                  onClick={() => {
                    if (!dragState.current.moved) {
                      rotateToDish(idx);
                    }
                  }}
                  aria-label={`Select ${dish.name} ($${dish.price.toFixed(2)})`}
                  style={{
                    width: `${plateBaseSize}px`,
                    height: `${plateBaseSize}px`,
                  }}
                  className="group absolute top-1/2 left-1/2 cursor-pointer rounded-full focus:outline-none"
                >
                  {/* Contact Shadow on the Ivory Marble Ring */}
                  <div
                    ref={(el) => {
                      shadowRefs.current[idx] = el;
                    }}
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%]"
                    style={{
                      bottom: "10%",
                      width: "80%",
                      height: "24%",
                      background:
                        "radial-gradient(ellipse at center, rgba(24,14,6,0.58) 0%, rgba(24,14,6,0.22) 55%, transparent 78%)",
                      filter: "blur(5px)",
                    }}
                  />

                  {/* Subtle active golden halo beneath front-center focal dish */}
                  {isSelected && (
                    <div
                      className="pointer-events-none absolute inset-2 rounded-full transition-opacity duration-500"
                      style={{
                        boxShadow: `0 0 34px ${dish.theme.glowColor}`,
                      }}
                    />
                  )}

                  {/* Upright Studio Plate Cutout */}
                  <div className="relative h-full w-full transition-transform duration-300 group-hover:scale-[1.04]">
                    <Image
                      src={dish.image}
                      alt={dish.name}
                      fill
                      priority
                      sizes="(max-width: 640px) 110px, 180px"
                      draggable={false}
                      className="pointer-events-none object-contain select-none"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Trust / Action Bar */}
      <div className="relative z-10 mx-auto mt-4 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 pt-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center gap-5 text-xs text-white/75 sm:gap-7">
          <span className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#e2bc73]" />
            Premium Cuisine
          </span>
          <span className="hidden h-3 w-[1px] bg-white/20 sm:inline-block" />
          <span className="flex items-center gap-2">
            <Gem className="h-4 w-4 text-[#e2bc73]" />
            Luxury Ambience
          </span>
          <span className="hidden h-3 w-[1px] bg-white/20 sm:inline-block" />
          <span className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#e2bc73]" />
            Fresh Ingredients
          </span>
        </div>

        <a
          href="#menu"
          className="inline-flex items-center gap-2 rounded-full border border-[#e2bc73]/45 bg-black/35 px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#f7e2b2] uppercase backdrop-blur-md transition hover:border-[#f0d192] hover:bg-[#e2bc73]/15"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#e2bc73]" />
          Explore Menu
          <ChevronRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
