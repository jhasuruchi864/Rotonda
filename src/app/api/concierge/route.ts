import { NextRequest, NextResponse } from "next/server";
import { DISHES, RESTAURANT_INFO, Dish } from "@/data/dishes";

interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

interface ConciergeResponse {
  reply: string;
  recommendedDishIds: Dish["id"][];
  source: "gemini" | "openai" | "fallback";
}

const VALID_IDS = new Set<Dish["id"]>(DISHES.map((d) => d.id));

function buildSystemPrompt(): string {
  const menuSummary = DISHES.map(
    (d) =>
      `- id: "${d.id}" | name: "${d.name}" | category: "${d.category}" | price: $${d.price.toFixed(
        2
      )} | prepTime: ${d.prepTime} | calories: ${d.calories} | ingredients: ${d.ingredients.join(
        ", "
      )} | allergens: ${d.allergens.join(", ")} | pairing: ${d.pairing} | description: ${
        d.shortDescription
      }`
  ).join("\n");

  return `You are the Rotonda AI Concierge for "${RESTAURANT_INFO.name}" ("${RESTAURANT_INFO.tagline}").
Only use the actual restaurant data and menu items below. Never invent dishes, prices, timings, or policies.

RESTAURANT INFO:
- Address: ${RESTAURANT_INFO.address}
- Hours: ${RESTAURANT_INFO.hours}
- Phone: ${RESTAURANT_INFO.phone}
- Email: ${RESTAURANT_INFO.email}
- Chef Note: ${RESTAURANT_INFO.chefNote}
- Reservations: Guests can book a table directly in the Reservation section on this website or call ${RESTAURANT_INFO.phone}.
- Ordering: Guests can add dishes to their Order Cart on this website.

MENU:
${menuSummary}

Respond ONLY with valid JSON matching this exact schema:
{
  "reply": "Warm, concise luxury-concierge response (2-4 sentences).",
  "recommendedDishIds": ["burger", "pasta"]
}
Only include dish IDs from the menu above in recommendedDishIds (0 to 3 items).`;
}

function fallbackConciergeReply(message: string): ConciergeResponse {
  const q = message.toLowerCase();

  if (q.includes("time") || q.includes("hour") || q.includes("open") || q.includes("close")) {
    return {
      reply: `Rotonda is open ${RESTAURANT_INFO.hours}. We are located at ${RESTAURANT_INFO.address}.`,
      recommendedDishIds: [],
      source: "fallback",
    };
  }

  if (q.includes("location") || q.includes("address") || q.includes("where") || q.includes("phone") || q.includes("contact")) {
    return {
      reply: `You can find us at ${RESTAURANT_INFO.address}. For direct assistance, call ${RESTAURANT_INFO.phone} or email ${RESTAURANT_INFO.email}.`,
      recommendedDishIds: [],
      source: "fallback",
    };
  }

  if (q.includes("reserv") || q.includes("book") || q.includes("table")) {
    return {
      reply: `You can reserve a table directly in the Reservation section on this page, or call our concierge at ${RESTAURANT_INFO.phone} (${RESTAURANT_INFO.hours}).`,
      recommendedDishIds: [],
      source: "fallback",
    };
  }

  if (q.includes("spicy") || q.includes("spice") || q.includes("hot")) {
    return {
      reply:
        "For bold, aromatic warmth, I recommend our Royal Hyderabadi Biryani (slow-cooked with saffron, caramelized onions, and whole spices) or the Artisanal Pepperoni Pizza.",
      recommendedDishIds: ["biryani", "pizza"],
      source: "fallback",
    };
  }

  if (q.includes("veg") || q.includes("vegetarian")) {
    return {
      reply:
        "Our vegetarian-friendly highlights include the Creamy Herb Penne Pasta and the Molten Chocolate Lava Cake for a decadent finish.",
      recommendedDishIds: ["pasta", "dessert"],
      source: "fallback",
    };
  }

  if (q.includes("two") || q.includes("combo") || q.includes("couple") || q.includes("pair")) {
    return {
      reply:
        "For two guests, I suggest sharing the Artisanal Pepperoni Pizza and Creamy Herb Penne Pasta, followed by the Molten Chocolate Lava Cake.",
      recommendedDishIds: ["pizza", "pasta", "dessert"],
      source: "fallback",
    };
  }

  if (q.includes("dessert") || q.includes("sweet") || q.includes("cake")) {
    return {
      reply:
        "Our signature sweet finale is the Molten Chocolate Lava Cake—warm dark Valrhona ganache served with vanilla bean gelato and fresh berries.",
      recommendedDishIds: ["dessert"],
      source: "fallback",
    };
  }

  if (q.includes("under") || q.includes("budget") || q.includes("cheap") || q.includes("500")) {
    const affordable = [...DISHES].sort((a, b) => a.price - b.price).slice(0, 3);
    return {
      reply: `Our most approachable courses on the menu are ${affordable
        .map((d) => `${d.name} ($${d.price.toFixed(2)})`)
        .join(", ")}.`,
      recommendedDishIds: affordable.map((d) => d.id),
      source: "fallback",
    };
  }

  return {
    reply:
      "Welcome to Rotonda. Tonight's chef highlights include our Wagyu Reserve Cheeseburger, Artisanal Pepperoni Pizza, and Royal Hyderabadi Biryani. Would you like a recommendation by taste, dietary preference, or pairing?",
    recommendedDishIds: ["burger", "pizza", "biryani"],
    source: "fallback",
  };
}

function parseAiJson(raw: string): { reply: string; recommendedDishIds: Dish["id"][] } | null {
  try {
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed?.reply !== "string") return null;
    const ids = Array.isArray(parsed.recommendedDishIds)
      ? parsed.recommendedDishIds.filter((id: unknown): id is Dish["id"] =>
          typeof id === "string" && VALID_IDS.has(id as Dish["id"])
        )
      : [];
    return { reply: parsed.reply, recommendedDishIds: ids.slice(0, 3) };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const history: ChatHistoryItem[] = Array.isArray(body?.history) ? body.history.slice(-6) : [];

    if (!message || message.length > 500) {
      return NextResponse.json(
        { error: "Please enter a valid message (1–500 characters)." },
        { status: 400 }
      );
    }

    const systemPrompt = buildSystemPrompt();
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [
              ...history.map((h) => ({
                role: h.role === "assistant" ? "model" : "user",
                parts: [{ text: h.content }],
              })),
              { role: "user", parts: [{ text: message }] },
            ],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const parsed = parseAiJson(text);
        if (parsed) {
          return NextResponse.json({ ...parsed, source: "gemini" } satisfies ConciergeResponse);
        }
      }
    }

    if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.4,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            ...history.map((h) => ({ role: h.role, content: h.content })),
            { role: "user", content: message },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content ?? "";
        const parsed = parseAiJson(text);
        if (parsed) {
          return NextResponse.json({ ...parsed, source: "openai" } satisfies ConciergeResponse);
        }
      }
    }

    return NextResponse.json(fallbackConciergeReply(message));
  } catch {
    return NextResponse.json(
      { error: "Unable to process your request right now. Please try again." },
      { status: 500 }
    );
  }
}
