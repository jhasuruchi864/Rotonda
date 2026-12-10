import { NextRequest, NextResponse } from "next/server";
import {
  RESTAURANT_TABLES,
  Reservation,
  SeatingZone,
  TIME_SLOTS,
  generateBookingId,
  isTableBooked,
  readReservations,
  writeReservations,
} from "@/lib/reservations-db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email")?.trim().toLowerCase();
    const isAdmin = searchParams.get("admin") === "1";

    const reservations = await readReservations();
    const sorted = [...reservations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    if (isAdmin) {
      const today = new Date().toISOString().slice(0, 10);
      const stats = {
        total: sorted.length,
        today: sorted.filter((r) => r.date === today).length,
        confirmed: sorted.filter((r) => r.status === "CONFIRMED").length,
        arrived: sorted.filter((r) => r.status === "ARRIVED").length,
        completed: sorted.filter((r) => r.status === "COMPLETED").length,
        cancelled: sorted.filter((r) => r.status === "CANCELLED").length,
      };
      return NextResponse.json({ reservations: sorted, stats });
    }

    if (email) {
      const mine = sorted.filter((r) => r.guestEmail.toLowerCase() === email);
      return NextResponse.json({ reservations: mine });
    }

    return NextResponse.json({ reservations: [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to load reservations." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const date = typeof body?.date === "string" ? body.date.trim() : "";
    const time = typeof body?.time === "string" ? body.time.trim() : "";
    const guests = Number(body?.guests);
    const tableId = typeof body?.tableId === "string" ? body.tableId.trim() : "";
    const zone = (typeof body?.zone === "string" ? body.zone : "indoor") as SeatingZone;
    const occasion = typeof body?.occasion === "string" ? body.occasion.trim() : "None";
    const specialRequests =
      typeof body?.specialRequests === "string" ? body.specialRequests.trim().slice(0, 400) : "";
    const guestName = typeof body?.guestName === "string" ? body.guestName.trim() : "";
    const guestEmail = typeof body?.guestEmail === "string" ? body.guestEmail.trim() : "";

    if (!date || !TIME_SLOTS.includes(time as (typeof TIME_SLOTS)[number])) {
      return NextResponse.json({ error: "Please select a valid date and time slot." }, { status: 400 });
    }

    if (!Number.isFinite(guests) || guests < 1 || guests > 12) {
      return NextResponse.json({ error: "Guest count must be between 1 and 12." }, { status: 400 });
    }

    const table = RESTAURANT_TABLES.find((t) => t.id === tableId);
    if (!table) {
      return NextResponse.json({ error: "Please select a valid table." }, { status: 400 });
    }

    if (table.capacity < guests) {
      return NextResponse.json(
        { error: `${table.name} seats up to ${table.capacity} guests.` },
        { status: 400 }
      );
    }

    if (!guestName || !guestEmail || !guestEmail.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid guest name and email address." },
        { status: 400 }
      );
    }

    const reservations = await readReservations();
    if (isTableBooked(reservations, table.id, date, time)) {
      return NextResponse.json(
        { error: `${table.name} is already reserved for ${date} at ${time}. Please choose another table or time.` },
        { status: 409 }
      );
    }

    const created: Reservation = {
      id: generateBookingId(),
      tableId: table.id,
      tableName: table.name,
      date,
      time,
      guests,
      zone: table.zone || zone,
      occasion: occasion || "None",
      specialRequests,
      guestName,
      guestEmail,
      status: "CONFIRMED",
      createdAt: new Date().toISOString(),
    };

    reservations.push(created);
    await writeReservations(reservations);

    return NextResponse.json({ reservation: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to complete reservation. Please try again." },
      { status: 500 }
    );
  }
}
