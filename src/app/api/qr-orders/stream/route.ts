import { NextRequest } from "next/server";
import { readQrStore } from "@/lib/qr-orders-db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get("orderId")?.trim() || "";
  const access = searchParams.get("access")?.trim() || "";

  if (!orderId || !access) {
    return new Response("Missing orderId or access token", { status: 400 });
  }

  const encoder = new TextEncoder();
  let lastUpdated = "";

  const stream = new ReadableStream({
    async start(controller) {
      const sendSnapshot = async () => {
        const store = await readQrStore();
        const order = store.orders.find(
          (o) =>
            o.id === orderId &&
            (o.orderAccessToken === access || o.token === access)
        );
        if (!order) return false;
        if (order.updatedAt !== lastUpdated) {
          lastUpdated = order.updatedAt;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ order })}\n\n`)
          );
        }
        return order.status !== "SERVED" && order.status !== "CANCELLED";
      };

      const keepGoing = await sendSnapshot();
      if (!keepGoing) {
        controller.close();
        return;
      }

      const interval = setInterval(async () => {
        try {
          const active = await sendSnapshot();
          if (!active) {
            clearInterval(interval);
            controller.close();
          }
        } catch {
          clearInterval(interval);
          controller.close();
        }
      }, 2000);

      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
