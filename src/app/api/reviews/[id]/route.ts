import { NextRequest, NextResponse } from "next/server";
import { readReviewsStore, writeReviewsStore } from "@/lib/reviews-db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const store = await readReviewsStore();
    const idx = store.reviews.findIndex((r) => r.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    const review = store.reviews[idx];
    const now = new Date().toISOString();

    if (body?.action === "helpful") {
      const voterEmail =
        typeof body?.voterEmail === "string" ? body.voterEmail.trim().toLowerCase() : "";
      if (!voterEmail || !voterEmail.includes("@")) {
        return NextResponse.json(
          { error: "Valid email is required to vote." },
          { status: 400 }
        );
      }

      const already = review.helpfulVoterEmails.includes(voterEmail);
      review.helpfulVoterEmails = already
        ? review.helpfulVoterEmails.filter((e) => e !== voterEmail)
        : [...review.helpfulVoterEmails, voterEmail];
      review.updatedAt = now;

      await writeReviewsStore(store);
      return NextResponse.json({ review });
    }

    if (body?.action === "moderate" && typeof body?.hidden === "boolean") {
      review.hidden = body.hidden;
      review.moderationHistory.unshift({
        action: body.hidden ? "HIDDEN" : "RESTORED",
        reason: typeof body?.reason === "string" ? body.reason : undefined,
        timestamp: now,
      });
      review.updatedAt = now;

      await writeReviewsStore(store);
      return NextResponse.json({ review });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to update review." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email")?.trim().toLowerCase() || "";

    const store = await readReviewsStore();
    const review = store.reviews.find((r) => r.id === id);
    if (!review) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }
    if (review.customerEmail !== email) {
      return NextResponse.json(
        { error: "You can only delete your own reviews." },
        { status: 403 }
      );
    }

    store.reviews = store.reviews.filter((r) => r.id !== id);
    await writeReviewsStore(store);
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete review." }, { status: 500 });
  }
}
