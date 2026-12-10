"use client";

import React from "react";
import Link from "next/link";
import { Crown, Gift, Sparkles, ArrowLeft, CheckCircle2, History } from "lucide-react";
import type { MemberProfile, RewardItem, TierConfig } from "@/lib/loyalty-db";

export default function MembershipPage() {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [member, setMember] = React.useState<MemberProfile | null>(null);
  const [tierConfigs, setTierConfigs] = React.useState<TierConfig[]>([]);
  const [rewards, setRewards] = React.useState<RewardItem[]>([]);
  const [nextTierCfg, setNextTierCfg] = React.useState<TierConfig | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/loyalty")
      .then((r) => r.json())
      .then((d) => {
        if (d.tierConfigs) setTierConfigs(d.tierConfigs);
        if (d.rewards) setRewards(d.rewards);
      })
      .catch(() => {});
  }, []);

  const loadMember = async (targetEmail: string) => {
    if (!targetEmail.trim()) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/loyalty?email=${encodeURIComponent(targetEmail.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Unable to load membership.");
      setMember(data.member);
      setNextTierCfg(data.nextTierCfg);
      if (data.tierConfigs) setTierConfigs(data.tierConfigs);
      if (data.rewards) setRewards(data.rewards);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load membership.");
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (rewardId: string) => {
    if (!member) return;
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/loyalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "redeem", email: member.email, rewardId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Redemption failed.");
      setMember(data.member);
      setMessage(`Reward redeemed! Use coupon code ${data.couponCode} at checkout.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Redemption failed.");
    }
  };

  const currentTierCfg = tierConfigs.find((t) => t.tier === member?.tier);
  const progressPct =
    member && nextTierCfg
      ? Math.min(100, Math.round((member.totalSpent / nextTierCfg.minSpend) * 100))
      : 100;

  return (
    <div className="min-h-screen bg-[#0b0704] px-4 py-8 text-[#fcf7ee] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2bc73]/25 pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.3em] text-[#e7c682] uppercase">
              Rotonda Royal Club
            </p>
            <h1 className="font-editorial mt-1 text-3xl text-[#faf2e3] sm:text-4xl">
              Royal Membership &amp; Loyalty Rewards
            </h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#e2bc73]/45 px-4 py-2 text-xs font-semibold text-[#f7d996] uppercase"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Rotonda
          </Link>
        </div>

        {/* Member Lookup / Enrollment */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadMember(email);
          }}
          className="flex flex-wrap gap-3 rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email to view or join Royal Membership..."
            required
            className="flex-1 rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name (optional)"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none sm:w-52"
          />
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] px-6 py-2.5 text-xs font-bold tracking-wider text-[#180e04] uppercase"
          >
            {loading ? "Loading..." : "Access Royal Wallet"}
          </button>
        </form>

        {error && (
          <p className="rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-xs text-red-200">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-xl border border-emerald-400/35 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200">
            {message}
          </p>
        )}

        {/* Member Dashboard */}
        {member && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Membership Card + Wallet */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-2xl border border-[#f7d996]/45 bg-gradient-to-br from-[#2b1d0b] via-[#140d05] to-[#090603] p-6 shadow-[0_20px_50px_rgba(229,169,59,0.18)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f7d996]/40 bg-[#e5a93b]/20 px-3 py-1 text-[11px] font-bold tracking-widest text-[#f7d996] uppercase">
                    <Crown className="h-3.5 w-3.5" />
                    {member.tier} MEMBER
                  </span>
                  <span className="text-xs text-white/60">
                    {member.completedOrders} Orders
                  </span>
                </div>

                <h2 className="font-editorial mt-4 text-2xl text-[#fcf7ee]">
                  {member.name}
                </h2>
                <p className="text-xs text-white/60">{member.email}</p>

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-center">
                  <div>
                    <p className="text-[11px] text-white/55">Available</p>
                    <p className="text-xl font-bold text-[#f7d996]">
                      {member.availablePoints}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/55">Lifetime</p>
                    <p className="text-xl font-semibold text-[#fcf7ee]">
                      {member.lifetimePoints}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/55">Redeemed</p>
                    <p className="text-xl font-semibold text-white/80">
                      {member.redeemedPoints}
                    </p>
                  </div>
                </div>

                {/* Progress to Next Tier */}
                <div className="mt-5">
                  <div className="flex justify-between text-[11px] text-white/70">
                    <span>
                      {nextTierCfg
                        ? `Progress to ${nextTierCfg.tier}`
                        : "Highest Royal Tier Achieved"}
                    </span>
                    <span>
                      ${member.totalSpent.toFixed(2)}
                      {nextTierCfg ? ` / $${nextTierCfg.minSpend}` : ""}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Active Coupons */}
              {member.redeemedCoupons.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <h3 className="font-editorial text-lg text-[#f7e5bc]">
                    Your Reward Coupons
                  </h3>
                  <div className="mt-3 space-y-2">
                    {member.redeemedCoupons.map((c) => (
                      <div
                        key={c.code}
                        className="flex items-center justify-between rounded-xl border border-[#e2bc73]/25 bg-black/40 px-3.5 py-2 text-xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-[#f7d996]">{c.code}</p>
                          <p className="text-white/65">{c.title}</p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            c.used
                              ? "bg-white/10 text-white/45"
                              : "bg-emerald-500/20 text-emerald-200"
                          }`}
                        >
                          {c.used ? "Used" : `$${c.discountAmount} Off`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Rewards Catalog + History */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-[#e2bc73]/25 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-[#f7d996]" />
                  <h3 className="font-editorial text-2xl text-[#f7e5bc]">
                    Redeem Rewards
                  </h3>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {rewards.map((r) => {
                    const canRedeem = member.availablePoints >= r.pointsCost;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-black/40 p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#fcf7ee]">{r.title}</p>
                          <p className="mt-1 text-xs text-white/65">{r.description}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between">
                          <span className="text-xs font-bold text-[#f7d996]">
                            {r.pointsCost} pts
                          </span>
                          <button
                            type="button"
                            disabled={!canRedeem}
                            onClick={() => handleRedeem(r.id)}
                            className="cursor-pointer rounded-full bg-[#e5a93b] px-4 py-1.5 text-[11px] font-bold text-[#180e04] uppercase disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Redeem
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Points History */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#f7d996]" />
                  <h3 className="font-editorial text-xl text-[#f7e5bc]">
                    Points Transaction History
                  </h3>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  {member.transactions.length === 0 ? (
                    <p className="text-white/55">
                      Complete a QR table order with your email to earn points!
                    </p>
                  ) : (
                    member.transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-white/85">{tx.description}</p>
                          <p className="text-[10px] text-white/45">
                            {new Date(tx.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={`font-semibold ${
                            tx.points >= 0 ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tier Benefits Overview */}
        <div className="grid gap-4 md:grid-cols-3">
          {tierConfigs.map((cfg) => (
            <div
              key={cfg.tier}
              className={`rounded-2xl border p-5 ${
                currentTierCfg?.tier === cfg.tier
                  ? "border-[#f7d996] bg-[#e5a93b]/10"
                  : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#f7d996]" />
                <h3 className="font-editorial text-xl text-[#f7e5bc]">{cfg.label}</h3>
              </div>
              <p className="mt-1 text-xs text-white/55">
                {cfg.minSpend === 0
                  ? "Default Tier"
                  : `Unlocks at $${cfg.minSpend}+ total spend`}
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/80">
                {cfg.benefits.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#e5a93b]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
