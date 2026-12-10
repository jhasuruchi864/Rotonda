import { NextRequest, NextResponse } from "next/server";
import {
  RESTAURANT_TABLES,
  TIME_SLOTS,
  isTableBooked,
  readReservations,
} from "@/lib/reservations-db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date") || "";
    const time = searchParams.get("time") || "";
    const guests = Number(searchParams.get("guests") || "2");
    const zone = searchParams.get("zone") || "all";

    if (!date || !time) {
      return NextResponse.json(
        { error: "Both date and time are required." },
        { status: 400 }
      );
    }

    const reservations = await readReservations();

    const tables = RESTAURANT_TABLES.map((table) => {
      const booked = isTableBooked(reservations, table.id, date, time);
      const fitsGuests = table.capacity >= guests;
      const matchesZone = zone === "all" || table.zone === zone;
      return {
        ...table,
        isAvailable: !booked,
        fitsGuests,
        matchesZone,
      };
    });

    const slots = TIME_SLOTS.map((slot) => {
      const availableCount = RESTAURANT_TABLES.filter(
        (t) =>
          t.capacity >= guests &&
          (zone === "all" || t.zone === zone) &&
          !isTableBooked(reservations, t.id, date, slot)
      ).length;
      return {
        time: slot,
        availableCount,
      };
    });

    return NextResponse.json({ tables, slots });
  } catch {
    return NextResponse.json(
      { error: "Failed to check table availability." },
      { status: 500 }
    );
  }
}
