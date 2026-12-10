import { NextRequest, NextResponse } from "next/server";
import {
  ReservationStatus,
  readReservations,
  writeReservations,
} from "@/lib/reservations-db";

const ALLOWED_STATUSES = new Set<ReservationStatus>([
  "PENDING",
  "CONFIRMED",
  "ARRIVED",
  "COMPLETED",
  "CANCELLED",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const status = body?.status as ReservationStatus;

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid reservation status." }, { status: 400 });
    }

    const reservations = await readReservations();
    const index = reservations.findIndex((r) => r.id === id);
    if (index === -1) {
      return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
    }

    reservations[index] = {
      ...reservations[index],
      status,
    };
    await writeReservations(reservations);

    return NextResponse.json({ reservation: reservations[index] });
  } catch {
    return NextResponse.json(
      { error: "Failed to update reservation." },
      { status: 500 }
    );
  }
}
