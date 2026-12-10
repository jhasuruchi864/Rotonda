import { NextRequest, NextResponse } from "next/server";
import { RESTAURANT_TABLES } from "@/lib/reservations-db";
import {
  TableQR,
  generateQrToken,
  readQrStore,
  writeQrStore,
} from "@/lib/qr-orders-db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token")?.trim();
    const store = await readQrStore();

    if (token) {
      const qr = store.tableQRs.find((t) => t.token === token);
      if (!qr || !qr.active) {
        return NextResponse.json(
          { error: "This table QR code is invalid or inactive." },
          { status: 403 }
        );
      }
      return NextResponse.json({
        table: qr,
        menuAvailability: store.menuAvailability,
      });
    }

    return NextResponse.json({
      tableQRs: store.tableQRs,
      allTables: RESTAURANT_TABLES,
      menuAvailability: store.menuAvailability,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load table QR configuration." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tableId = typeof body?.tableId === "string" ? body.tableId.trim() : "";
    const meta = RESTAURANT_TABLES.find((t) => t.id === tableId);

    if (!meta) {
      return NextResponse.json({ error: "Invalid restaurant table." }, { status: 400 });
    }

    const store = await readQrStore();
    const existingIdx = store.tableQRs.findIndex((t) => t.tableId === tableId);
    const nextQr: TableQR = {
      tableId: meta.id,
      tableName: meta.name,
      capacity: meta.capacity,
      zone: meta.zone,
      token: generateQrToken(),
      active: true,
      createdAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      store.tableQRs[existingIdx] = nextQr;
    } else {
      store.tableQRs.push(nextQr);
    }

    await writeQrStore(store);
    return NextResponse.json({ tableQR: nextQr }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate QR code." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const store = await readQrStore();

    if (typeof body?.dishId === "string" && typeof body?.available === "boolean") {
      store.menuAvailability[body.dishId] = body.available;
      await writeQrStore(store);
      return NextResponse.json({ menuAvailability: store.menuAvailability });
    }

    if (typeof body?.tableId === "string" && typeof body?.active === "boolean") {
      const idx = store.tableQRs.findIndex((t) => t.tableId === body.tableId);
      if (idx === -1) {
        return NextResponse.json({ error: "Table QR not found." }, { status: 404 });
      }
      store.tableQRs[idx].active = body.active;
      await writeQrStore(store);
      return NextResponse.json({ tableQR: store.tableQRs[idx] });
    }

    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to update settings." }, { status: 500 });
  }
}
