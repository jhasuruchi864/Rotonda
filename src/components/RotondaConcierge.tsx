"use client";

import React from "react";
import Image from "next/image";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Trash2,
  ShoppingBag,
  Check,
} from "lucide-react";
import { DISHES, Dish } from "@/data/dishes";

interface RotondaConciergeProps {
  onAddToCart: (dish: Dish, quantity?: number) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedDishes?: Dish[];
}

const SUGGESTED_QUESTIONS = [
  "Suggest something spicy",
  "Recommend vegetarian dishes",
  "What should I order for dinner?",
  "Combo for two people",
  "Restaurant timings & location",
];

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to Rotonda. I am your personal dining concierge—ask me for dish recommendations, dietary options, drink pairings, or restaurant timings.",
};

export default function RotondaConcierge({ onAddToCart }: RotondaConciergeProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [addedId, setAddedId] = React.useState<string | null>(null);

  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to reach the concierge.");
      }

      const recommendedDishes: Dish[] = Array.isArray(data.recommendedDishIds)
        ? data.recommendedDishIds
            .map((id: string) => DISHES.find((d) => d.id === id))
            .filter((d: Dish | undefined): d is Dish => Boolean(d))
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          recommendedDishes,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([WELCOME_MESSAGE]);
    setError(null);
  };

  const handleQuickAdd = (dish: Dish) => {
    onAddToCart(dish, 1);
    setAddedId(dish.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === dish.id ? null : prev));
    }, 1400);
  };

  return (
    <div className="fixed right-5 bottom-16 z-50 sm:right-8 sm:bottom-20">
      {/* Chat Panel */}
      <div
        className={`mb-3 flex w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-[#e2bc73]/35 bg-[#0c0805]/95 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl transition-all duration-300 sm:w-[400px] ${
          isOpen
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0 h-0 mb-0 border-0"
        }`}
        style={{ maxHeight: isOpen ? "min(78vh, 620px)" : "0px" }}
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e2bc73]/20 bg-gradient-to-r from-[#1a1108] to-[#0f0a06] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e2bc73]/50 bg-[#e5a93b]/15 text-[#f7d996]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-editorial text-base font-semibold tracking-wide text-[#fcf7ee]">
                ROTONDA CONCIERGE
              </h3>
              <p className="text-[11px] text-[#f0d192]/80">AI Dining &amp; Menu Assistant</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClear}
              title="Clear chat"
              aria-label="Clear chat"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-[#f7d996]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Close concierge"
              aria-label="Close concierge"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                  msg.role === "user"
                    ? "rounded-br-sm bg-gradient-to-r from-[#e5a93b] to-[#c98a2b] font-medium text-[#180e04]"
                    : "rounded-bl-sm border border-white/10 bg-white/[0.06] text-[#fcf7ee]/90"
                }`}
              >
                {msg.content}
              </div>

              {/* Recommended Dish Cards */}
              {msg.recommendedDishes && msg.recommendedDishes.length > 0 && (
                <div className="mt-2.5 w-full space-y-2">
                  {msg.recommendedDishes.map((dish) => {
                    const isAdded = addedId === dish.id;
                    return (
                      <div
                        key={dish.id}
                        className="flex items-center gap-3 rounded-xl border border-[#e2bc73]/25 bg-black/50 p-2.5 transition hover:border-[#e2bc73]/50"
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white/5">
                          <Image
                            src={dish.image}
                            alt={dish.name}
                            fill
                            sizes="56px"
                            className="object-contain p-0.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#fcf7ee]">
                            {dish.name}
                          </p>
                          <p className="line-clamp-1 text-[11px] text-white/60">
                            {dish.shortDescription}
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[#f7d996]">
                            ${dish.price.toFixed(2)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(dish)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#e5a93b] px-3 py-1.5 text-[11px] font-semibold text-[#180e04] transition hover:brightness-110"
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3 w-3" /> Added
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="h-3 w-3" /> Add
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs text-white/70 w-fit">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#e5a93b]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#e5a93b] [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#e5a93b] [animation-delay:300ms]" />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/30 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Suggested Questions */}
        {messages.length <= 2 && (
          <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-4 py-2.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="cursor-pointer rounded-full border border-[#e2bc73]/30 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#f0d192] transition hover:border-[#f0d192] hover:bg-[#e2bc73]/15"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 border-t border-[#e2bc73]/20 bg-black/60 px-3 py-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about dishes, spice, timings..."
            maxLength={500}
            className="flex-1 bg-transparent px-2 py-1 text-xs text-[#fcf7ee] placeholder-white/40 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#f7d996] to-[#e5a93b] text-[#180e04] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close Rotonda AI Concierge" : "Open Rotonda AI Concierge"}
        className="ml-auto flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-[#f7d996]/60 bg-gradient-to-br from-[#2a1c0b] via-[#170f06] to-[#0b0703] text-[#f7d996] shadow-[0_12px_35px_rgba(229,169,59,0.35)] transition hover:scale-105 hover:border-[#f7d996]"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </div>
  );
}
