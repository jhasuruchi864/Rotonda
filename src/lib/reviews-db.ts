import fs from "node:fs/promises";
import path from "node:path";
import { Dish } from "@/data/dishes";

export type SentimentLabel = "Positive" | "Negative" | "Neutral" | "Pending";

export interface ModerationEntry {
  action: "HIDDEN" | "RESTORED";
  reason?: string;
  timestamp: string;
}

export interface FoodReview {
  id: string;
  dishId: Dish["id"];
  orderId: string;
  customerEmail: string;
  customerName: string;
  rating: number;
  categories: string[];
  comment: string;
  photos: string[];
  verifiedPurchase: boolean;
  sentiment: SentimentLabel;
  sentimentAspects: string[];
  helpfulVoterEmails: string[];
  hidden: boolean;
  moderationHistory: ModerationEntry[];
  createdAt: string;
  updatedAt: string;
}

interface ReviewsStore {
  reviews: FoodReview[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "reviews.json");

export async function readReviewsStore(): Promise<ReviewsStore> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<ReviewsStore>;
    return {
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return { reviews: [] };
  }
}

export async function writeReviewsStore(store: ReviewsStore): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(store, null, 2), "utf8");
}

export function computeDishStats(reviews: FoodReview[], dishId: Dish["id"]) {
  const visible = reviews.filter((r) => r.dishId === dishId && !r.hidden);
  const totalReviews = visible.length;
  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  let sum = 0;
  for (const r of visible) {
    sum += r.rating;
    const key = Math.min(5, Math.max(1, Math.round(r.rating)));
    distribution[key] = (distribution[key] || 0) + 1;
  }

  const averageRating =
    totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;

  const lovedAspects = new Set<string>();
  const improveAspects = new Set<string>();

  for (const r of visible) {
    for (const aspect of r.sentimentAspects || []) {
      if (r.sentiment === "Positive" || r.rating >= 4) {
        lovedAspects.add(aspect);
      } else if (r.sentiment === "Negative" || r.rating <= 2) {
        improveAspects.add(aspect);
      }
    }
  }

  return {
    averageRating,
    totalReviews,
    distribution,
    aiSummary: {
      insufficientData: totalReviews < 2,
      loved: Array.from(lovedAspects).slice(0, 4),
      improve: Array.from(improveAspects).slice(0, 4),
    },
  };
}
