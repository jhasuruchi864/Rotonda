import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { DISHES, Dish } from "@/data/dishes";
import { readQrStore } from "@/lib/qr-orders-db";
import {
  FoodReview,
  SentimentLabel,
  computeDishStats,
  readReviewsStore,
  writeReviewsStore,
} from "@/lib/reviews-db";

const VALID_DISH_IDS = new Set<Dish["id"]>(DISHES.map((d) => d.id));
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "reviews");

async function analyzeReviewSentiment(
  dishName: string,
  rating: number,
  comment: string
): Promise<{ sentiment: SentimentLabel; aspects: string[] }> {
  const prompt = `Analyze this verified restaurant review for "${dishName}" (rated ${rating}/5):
"${comment}"

Respond ONLY with valid JSON:
{
  "sentiment": "Positive" | "Negative" | "Neutral",
  "aspects": ["short phrase 1", "short phrase 2"]
}`;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const parsed = JSON.parse(raw);
        if (
          parsed?.sentiment === "Positive" ||
          parsed?.sentiment === "Negative" ||
          parsed?.sentiment === "Neutral"
        ) {
          return {
            sentiment: parsed.sentiment,
            aspects: Array.isArray(parsed.aspects)
              ? parsed.aspects.filter((a: unknown): a is string => typeof a === "string").slice(0, 4)
              : [],
          };
        }
      }
    } catch {
      // fall through
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = JSON.parse(data?.choices?.[0]?.message?.content ?? "{}");
        if (
          parsed?.sentiment === "Positive" ||
          parsed?.sentiment === "Negative" ||
          parsed?.sentiment === "Neutral"
        ) {
          return {
            sentiment: parsed.sentiment,
            aspects: Array.isArray(parsed.aspects)
              ? parsed.aspects.filter((a: unknown): a is string => typeof a === "string").slice(0, 4)
              : [],
          };
        }
      }
    } catch {
      // fall through
    }
  }

  return { sentiment: "Pending", aspects: [] };
}

async function savePhotoDataUrls(photos: unknown[]): Promise<string[]> {
  const saved: string[] = [];
  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  for (const item of photos.slice(0, 3)) {
    if (typeof item !== "string") continue;
    const match = item.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) continue;

    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.byteLength > 2 * 1024 * 1024) {
      throw new Error("Each uploaded photo must be under 2MB.");
    }

    const filename = `rev-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
    saved.push(`/uploads/reviews/${filename}`);
  }
  return saved;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dishId = searchParams.get("dishId") as Dish["id"] | null;
    const sort = searchParams.get("sort") || "recent";
    const isAdmin = searchParams.get("admin") === "1";

    const store = await readReviewsStore();

    if (isAdmin) {
      const all = [...store.reviews].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const visible = all.filter((r) => !r.hidden);
      const total = visible.length;
      const pos = visible.filter((r) => r.sentiment === "Positive").length;
      const neg = visible.filter((r) => r.sentiment === "Negative").length;
      const neu = visible.filter((r) => r.sentiment === "Neutral").length;
      const avgRating =
        total > 0
          ? Number((visible.reduce((s, r) => s + r.rating, 0) / total).toFixed(1))
          : 0;

      const dishRatings = DISHES.map((d) => ({
        dishId: d.id,
        name: d.name,
        ...computeDishStats(all, d.id),
      }));

      return NextResponse.json({
        reviews: all,
        analytics: {
          totalReviews: total,
          averageRating: avgRating,
          positivePct: total > 0 ? Math.round((pos / total) * 100) : 0,
          negativePct: total > 0 ? Math.round((neg / total) * 100) : 0,
          neutralPct: total > 0 ? Math.round((neu / total) * 100) : 0,
          dishRatings,
        },
      });
    }

    if (dishId && VALID_DISH_IDS.has(dishId)) {
      const visible = store.reviews.filter((r) => r.dishId === dishId && !r.hidden);
      if (sort === "highest") {
        visible.sort((a, b) => b.rating - a.rating);
      } else if (sort === "lowest") {
        visible.sort((a, b) => a.rating - b.rating);
      } else if (sort === "helpful") {
        visible.sort((a, b) => b.helpfulVoterEmails.length - a.helpfulVoterEmails.length);
      } else {
        visible.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }

      const stats = computeDishStats(store.reviews, dishId);
      return NextResponse.json({ reviews: visible, stats });
    }

    return NextResponse.json({ reviews: [] });
  } catch {
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dishId = body?.dishId as Dish["id"];
    const orderId = typeof body?.orderId === "string" ? body.orderId.trim().toUpperCase() : "";
    const customerEmail =
      typeof body?.customerEmail === "string" ? body.customerEmail.trim().toLowerCase() : "";
    const customerName =
      typeof body?.customerName === "string" ? body.customerName.trim() : "";
    const rating = Number(body?.rating);
    const comment = typeof body?.comment === "string" ? body.comment.trim() : "";
    const categories = Array.isArray(body?.categories)
      ? body.categories.filter((c: unknown): c is string => typeof c === "string")
      : [];
    const rawPhotos = Array.isArray(body?.photos) ? body.photos : [];

    if (!VALID_DISH_IDS.has(dishId)) {
      return NextResponse.json({ error: "Invalid dish." }, { status: 400 });
    }
    if (!orderId) {
      return NextResponse.json(
        { error: "A completed Order ID is required for verified reviews." },
        { status: 400 }
      );
    }
    if (!customerEmail || !customerEmail.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5." }, { status: 400 });
    }
    if (comment.length < 10 || comment.length > 1000) {
      return NextResponse.json(
        { error: "Review must be between 10 and 1000 characters." },
        { status: 400 }
      );
    }

    // Verify eligible completed order
    const qrStore = await readQrStore();
    const order = qrStore.orders.find((o) => o.id === orderId);
    if (!order || order.status !== "SERVED") {
      return NextResponse.json(
        { error: "Only completed (SERVED) orders are eligible for verified reviews." },
        { status: 403 }
      );
    }
    if (!order.items.some((i) => i.dishId === dishId)) {
      return NextResponse.json(
        { error: "You can only review dishes included in this order." },
        { status: 403 }
      );
    }
    if (order.memberEmail && order.memberEmail !== customerEmail) {
      return NextResponse.json(
        { error: "Order email does not match your email." },
        { status: 403 }
      );
    }

    const store = await readReviewsStore();
    const duplicate = store.reviews.some(
      (r) => r.orderId === orderId && r.dishId === dishId
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "You have already reviewed this dish for this order." },
        { status: 409 }
      );
    }

    const photos = await savePhotoDataUrls(rawPhotos);
    const dish = DISHES.find((d) => d.id === dishId)!;
    const ai = await analyzeReviewSentiment(dish.name, rating, comment);
    const now = new Date().toISOString();

    const review: FoodReview = {
      id: `REV-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      dishId,
      orderId,
      customerEmail,
      customerName: customerName || customerEmail.split("@")[0],
      rating,
      categories,
      comment,
      photos,
      verifiedPurchase: true,
      sentiment: ai.sentiment,
      sentimentAspects: ai.aspects,
      helpfulVoterEmails: [],
      hidden: false,
      moderationHistory: [],
      createdAt: now,
      updatedAt: now,
    };

    store.reviews.unshift(review);
    await writeReviewsStore(store);

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit review." },
      { status: 500 }
    );
  }
}
