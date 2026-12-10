import { NextRequest, NextResponse } from "next/server";
import {
  MembershipTier,
  getOrCreateMember,
  readLoyaltyStore,
  writeLoyaltyStore,
} from "@/lib/loyalty-db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email")?.trim().toLowerCase();
    const isAdmin = searchParams.get("admin") === "1";

    const store = await readLoyaltyStore();

    if (isAdmin) {
      return NextResponse.json({
        members: store.members,
        tierConfigs: store.tierConfigs,
        rewards: store.rewards,
      });
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json({
        tierConfigs: store.tierConfigs,
        rewards: store.rewards.filter((r) => r.active),
      });
    }

    const member = getOrCreateMember(store, email);
    await writeLoyaltyStore(store);

    const currentTierCfg = store.tierConfigs.find((t) => t.tier === member.tier);
    const sortedTiers = [...store.tierConfigs].sort((a, b) => a.minSpend - b.minSpend);
    const nextTierCfg = sortedTiers.find((t) => t.minSpend > member.totalSpent) || null;

    return NextResponse.json({
      member,
      currentTierCfg,
      nextTierCfg,
      tierConfigs: store.tierConfigs,
      rewards: store.rewards.filter((r) => r.active),
    });
  } catch {
    return NextResponse.json({ error: "Failed to load loyalty data." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }

    const store = await readLoyaltyStore();
    const member = getOrCreateMember(store, email, name);

    if (action === "enroll") {
      if (name) member.name = name;
      await writeLoyaltyStore(store);
      return NextResponse.json({ member });
    }

    if (action === "redeem") {
      const rewardId = typeof body?.rewardId === "string" ? body.rewardId : "";
      const reward = store.rewards.find((r) => r.id === rewardId && r.active);
      if (!reward) {
        return NextResponse.json({ error: "Reward not found." }, { status: 404 });
      }
      if (member.availablePoints < reward.pointsCost) {
        return NextResponse.json(
          { error: `You need ${reward.pointsCost} points to redeem ${reward.title}.` },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      const code = `ROY-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

      member.availablePoints -= reward.pointsCost;
      member.redeemedPoints += reward.pointsCost;
      member.redeemedCoupons.unshift({
        code,
        rewardId: reward.id,
        title: reward.title,
        discountAmount: reward.discountAmount,
        used: false,
        createdAt: now,
      });
      member.transactions.unshift({
        id: `TX-${Date.now()}`,
        type: "REDEEM",
        points: -reward.pointsCost,
        description: `Redeemed ${reward.title} (${code})`,
        createdAt: now,
      });

      await writeLoyaltyStore(store);
      return NextResponse.json({ member, couponCode: code });
    }

    return NextResponse.json({ error: "Invalid loyalty action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Loyalty request failed." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const tier = body?.tier as MembershipTier;
    const store = await readLoyaltyStore();
    const idx = store.tierConfigs.findIndex((t) => t.tier === tier);
    if (idx === -1) {
      return NextResponse.json({ error: "Invalid tier." }, { status: 400 });
    }

    if (typeof body.minSpend === "number" && body.minSpend >= 0) {
      store.tierConfigs[idx].minSpend = body.minSpend;
    }
    if (typeof body.pointsPerDollar === "number" && body.pointsPerDollar > 0) {
      store.tierConfigs[idx].pointsPerDollar = body.pointsPerDollar;
    }
    if (typeof body.discountPercent === "number" && body.discountPercent >= 0) {
      store.tierConfigs[idx].discountPercent = body.discountPercent;
    }

    await writeLoyaltyStore(store);
    return NextResponse.json({ tierConfigs: store.tierConfigs });
  } catch {
    return NextResponse.json({ error: "Failed to update tier config." }, { status: 500 });
  }
}
