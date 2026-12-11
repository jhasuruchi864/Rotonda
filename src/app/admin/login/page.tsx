"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Invalid passcode.");
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0704] px-6 text-center text-[#fcf7ee]">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#e2bc73]/45 bg-[#e5a93b]/15 text-[#f7d996]">
        <Lock className="h-6 w-6" />
      </div>
      <h1 className="font-editorial text-3xl text-[#f7d996]">
        Rotonda Private Admin
      </h1>
      <p className="mt-2 max-w-sm text-xs text-white/65">
        Sign in to access the centralized restaurant management dashboard.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 w-full max-w-xs space-y-3">
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Admin Passcode (default: ROTONDA-ADMIN)"
          required
          className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-[#fcf7ee] placeholder-white/40 focus:border-[#e5a93b] focus:outline-none"
        />
        {error && <p className="text-xs text-red-300">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] py-2.5 text-xs font-bold tracking-wider text-[#180e04] uppercase"
        >
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <Link href="/" className="mt-5 text-xs text-white/55 underline">
        Return to Customer Website
      </Link>
    </div>
  );
}
