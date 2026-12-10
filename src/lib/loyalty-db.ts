import fs from "node:fs/promises";
import path from "node:path";

export type MembershipTier = "SILVER" | "GOLD" | "PLATINUM";

export interface TierConfig {
  tier: MembershipTier;
  label: string;
  minSpend: number;
  pointsPerDollar: number;
  discountPercent: number;
  benefits: string[];
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  discountAmount: number;
  type: "coupon" | "dessert" | "beverage" | "offer";
  active: boolean;
}

export interface PointsTransaction {
  id: string;
  type: "EARN" | "REDEEM";
  points: number;
  description: string;
  orderId?: string;
  createdAt: string;
}

export interface RedeemedCoupon {
  code: string;
  rewardId: string;
  title: string;
  discountAmount: number;
  used: boolean;
  createdAt: string;
}

export interface MemberProfile {
  email: string;
  name: string;
  tier: MembershipTier;
  availablePoints: number;
  lifetimePoints: number;
  redeemedPoints: number;
  totalSpent: number;
  completedOrders: number;
  creditedOrderIds: string[];
  redeemedCoupons: RedeemedCoupon[];
  transactions: PointsTransaction[];
  tierHistory: { tier: MembershipTier; reason: string; timestamp: string }[];
  createdAt: string;
}

interface LoyaltyStore {
  tierConfigs: TierConfig[];
  rewards: RewardItem[];
  members: MemberProfile[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "loyalty.json");

const DEFAULT_TIERS: TierConfig[] = [
  {
    tier: "SILVER",
    label: "Silver Membership",
    minSpend: 0,
    pointsPerDollar: 10,
    discountPercent: 0,
    benefits: [
      "10 loyalty points per $1 spent",
      "Birthday reward surprise",
      "Member-only seasonal offers",
    ],
  },
  {
    tier: "GOLD",
    label: "Gold Membership",
    minSpend: 150,
    pointsPerDollar: 15,
    discountPercent: 5,
    benefits: [
      "15 loyalty points per $1 spent",
      "5% exclusive member discount",
      "Priority table reservation",
      "Special member dining offers",
    ],
  },
  {
    tier: "PLATINUM",
    label: "Platinum Membership",
    minSpend: 400,
    pointsPerDollar: 20,
    discountPercent: 10,
    benefits: [
      "20 loyalty points per $1 spent",
      "10% VIP dining discount",
      "Complimentary birthday tasting",
      "Priority concierge & VIP offers",
    ],
  },
];

const DEFAULT_REWARDS: RewardItem[] = [
  {
    id: "rew-5",
    title: "$5 Dining Credit",
    description: "Instant $5 off your next Rotonda table order.",
    pointsCost: 250,
    discountAmount: 5,
    type: "coupon",
    active: true,
  },
  {
    id: "rew-dessert",
    title: "Complimentary Lava Cake",
    description: "Redeem for $12.50 credit toward Molten Chocolate Lava Cake.",
    pointsCost: 500,
    discountAmount: 12.5,
    type: "dessert",
    active: true,
  },
  {
    id: "rew-bev",
    title: "Artisanal Pairing Beverage",
    description: "$8 credit toward any signature mocktail or pairing.",
    pointsCost: 350,
    discountAmount: 8,
    type: "beverage",
    active: true,
  },
  {
    id: "rew-vip",
    title: "$25 Royal Feast Voucher",
    description: "Exclusive $25 dining credit for Gold & Platinum members.",
    pointsCost: 1000,
    discountAmount: 25,
    type: "offer",
    active: true,
  },
];

export async function readLoyaltyStore(): Promise<LoyaltyStore> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LoyaltyStore>;
    return {
      tierConfigs: Array.isArray(parsed.tierConfigs) && parsed.tierConfigs.length === 3
        ? parsed.tierConfigs
        : DEFAULT_TIERS,
      rewards: Array.isArray(parsed.rewards) && parsed.rewards.length > 0
        ? parsed.rewards
        : DEFAULT_REWARDS,
      members: Array.isArray(parsed.members) ? parsed.members : [],
    };
  } catch {
    return {
      tierConfigs: DEFAULT_TIERS,
      rewards: DEFAULT_REWARDS,
      members: [],
    };
  }
}

export async function writeLoyaltyStore(store: LoyaltyStore): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(store, null, 2), "utf8");
}

export function evaluateTier(totalSpent: number, configs: TierConfig[]): MembershipTier {
  const sorted = [...configs].sort((a, b) => b.minSpend - a.minSpend);
  for (const cfg of sorted) {
    if (totalSpent >= cfg.minSpend) return cfg.tier;
  }
  return "SILVER";
}

export function getOrCreateMember(
  store: LoyaltyStore,
  email: string,
  name?: string
): MemberProfile {
  const normalized = email.trim().toLowerCase();
  let member = store.members.find((m) => m.email === normalized);
  if (!member) {
    const now = new Date().toISOString();
    member = {
      email: normalized,
      name: name?.trim() || normalized.split("@")[0],
      tier: "SILVER",
      availablePoints: 0,
      lifetimePoints: 0,
      redeemedPoints: 0,
      totalSpent: 0,
      completedOrders: 0,
      creditedOrderIds: [],
      redeemedCoupons: [],
      transactions: [],
      tierHistory: [{ tier: "SILVER", reason: "Enrolled in Royal Membership", timestamp: now }],
      createdAt: now,
    };
    store.members.push(member);
  }
  return member;
}
