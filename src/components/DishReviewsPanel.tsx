"use client";

import React from "react";
import { Star, ThumbsUp, ShieldCheck, Sparkles, Upload, Trash2 } from "lucide-react";
import type { Dish } from "@/data/dishes";
import type { FoodReview } from "@/lib/reviews-db";

interface DishStats {
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
  aiSummary: {
    insufficientData: boolean;
    loved: string[];
    improve: string[];
  };
}

const CATEGORIES = ["Taste", "Quality", "Presentation", "Value for Money"];

export default function DishReviewsPanel({ dishId }: { dishId: Dish["id"] }) {
  const [reviews, setReviews] = React.useState<FoodReview[]>([]);
  const [stats, setStats] = React.useState<DishStats | null>(null);
  const [sort, setSort] = React.useState<"recent" | "highest" | "lowest" | "helpful">("recent");
  const [showForm, setShowForm] = React.useState(false);

  // Form state
  const [orderId, setOrderId] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [rating, setRating] = React.useState(5);
  const [selectedCats, setSelectedCats] = React.useState<string[]>(["Taste", "Quality"]);
  const [comment, setComment] = React.useState("");
  const [photos, setPhotos] = React.useState<string[]>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const loadReviews = React.useCallback(async () => {
    const res = await fetch(`/api/reviews?dishId=${dishId}&sort=${sort}`);
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      setStats(data.stats || null);
    }
  }, [dishId, sort]);

  React.useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024) {
        setError("Each photo must be under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPhotos((prev) => [...prev.slice(0, 2), reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dishId,
          orderId,
          customerEmail,
          customerName,
          rating,
          categories: selectedCats,
          comment,
          photos,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to submit review.");
      setSuccess("Verified review submitted!");
      setComment("");
      setPhotos([]);
      setShowForm(false);
      loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (reviewId: string) => {
    const voter = customerEmail.trim() || window.prompt("Enter your email to vote:") || "";
    if (!voter.includes("@")) return;
    const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "helpful", voterEmail: voter }),
    });
    if (res.ok) loadReviews();
  };

  const handleDelete = async (reviewId: string, email: string) => {
    const res = await fetch(
      `/api/reviews/${encodeURIComponent(reviewId)}?email=${encodeURIComponent(email)}`,
      { method: "DELETE" }
    );
    if (res.ok) loadReviews();
  };

  return (
    <div className="mt-6 border-t border-white/10 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-editorial text-xl text-[#f7e5bc]">
            Verified Guest Reviews
          </h4>
          <p className="text-xs text-white/60">
            {stats && stats.totalReviews > 0
              ? `${stats.averageRating} ★ average across ${stats.totalReviews} verified reviews`
              : "No verified reviews yet"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="cursor-pointer rounded-full border border-[#e2bc73]/45 bg-[#e5a93b]/15 px-4 py-1.5 text-xs font-semibold text-[#f7d996] uppercase"
        >
          {showForm ? "Close Form" : "Write Verified Review"}
        </button>
      </div>

      {/* AI Summary */}
      {stats && stats.totalReviews > 0 && (
        <div className="mt-4 rounded-xl border border-[#e2bc73]/25 bg-black/40 p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#f7d996]">
            <Sparkles className="h-3.5 w-3.5" />
            AI Feedback Summary ({stats.totalReviews} analyzed)
          </div>
          {stats.aiSummary.insufficientData ? (
            <p className="mt-1 text-white/60">
              More verified reviews needed for a full AI summary.
            </p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {stats.aiSummary.loved.length > 0 && (
                <div>
                  <p className="font-semibold text-emerald-300">What customers love:</p>
                  <ul className="mt-1 list-disc pl-4 text-white/75">
                    {stats.aiSummary.loved.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {stats.aiSummary.improve.length > 0 && (
                <div>
                  <p className="font-semibold text-amber-300">Areas to improve:</p>
                  <ul className="mt-1 list-disc pl-4 text-white/75">
                    {stats.aiSummary.improve.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Submit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-white/15 bg-black/50 p-4 text-xs"
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Completed Order ID (ORD-...)"
              required
              className="rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-[#fcf7ee] placeholder-white/40"
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Your Email"
              required
              className="rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-[#fcf7ee] placeholder-white/40"
            />
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Name"
              className="rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-[#fcf7ee] placeholder-white/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-white/70">Rating:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className="cursor-pointer"
              >
                <Star
                  className={`h-4 w-4 ${
                    n <= rating ? "fill-[#e5a93b] text-[#e5a93b]" : "text-white/30"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const active = selectedCats.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() =>
                    setSelectedCats((prev) =>
                      active ? prev.filter((x) => x !== c) : [...prev, c]
                    )
                  }
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] ${
                    active
                      ? "border-[#f7d996] bg-[#e5a93b]/20 text-[#f7d996]"
                      : "border-white/15 text-white/60"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience (min 10 characters)..."
            required
            className="w-full rounded-lg border border-white/15 bg-black/60 p-2.5 text-[#fcf7ee] placeholder-white/40"
          />

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-white/75 hover:border-[#e2bc73]">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Photos ({photos.length}/3)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>

          {error && <p className="text-red-300">{error}</p>}
          {success && <p className="text-emerald-300">{success}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2 text-xs font-bold text-[#180e04] uppercase"
          >
            {submitting ? "Submitting..." : "Submit Verified Review"}
          </button>
        </form>
      )}

      {/* Sort Filters */}
      {reviews.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(
            [
              { id: "recent", label: "Most Recent" },
              { id: "highest", label: "Highest Rated" },
              { id: "lowest", label: "Lowest Rated" },
              { id: "helpful", label: "Most Helpful" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSort(f.id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] ${
                sort === f.id
                  ? "bg-[#e5a93b] font-semibold text-[#180e04]"
                  : "border border-white/15 text-white/65"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Reviews List */}
      <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto pr-1">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-xl border border-white/10 bg-black/40 p-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#fcf7ee]">{rev.customerName}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </span>
                <span className="text-[#f7d996]">{rev.rating} ★</span>
              </div>
              <span className="text-[10px] text-white/45">
                {new Date(rev.createdAt).toLocaleDateString()}
              </span>
            </div>

            <p className="mt-1.5 text-white/80">{rev.comment}</p>

            {rev.photos.length > 0 && (
              <div className="mt-2 flex gap-2">
                {rev.photos.map((src) => (
                  <img
                    key={src}
                    src={src}
                    alt="Guest food review"
                    className="h-14 w-14 rounded-lg object-cover border border-white/15"
                  />
                ))}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleHelpful(rev.id)}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-white/60 hover:text-[#f7d996]"
              >
                <ThumbsUp className="h-3 w-3" />
                Helpful ({rev.helpfulVoterEmails.length})
              </button>
              {customerEmail.trim().toLowerCase() === rev.customerEmail && (
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id, rev.customerEmail)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-red-300/80 hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
