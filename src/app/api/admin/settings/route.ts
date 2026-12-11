import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { readAdminSettings, writeAdminSettings } from "@/lib/admin-settings-db";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await readAdminSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const current = await readAdminSettings();
    const updated = {
      ...current,
      restaurantName: typeof body.restaurantName === "string" ? body.restaurantName.trim() : current.restaurantName,
      tagline: typeof body.tagline === "string" ? body.tagline.trim() : current.tagline,
      address: typeof body.address === "string" ? body.address.trim() : current.address,
      phone: typeof body.phone === "string" ? body.phone.trim() : current.phone,
      email: typeof body.email === "string" ? body.email.trim() : current.email,
      openingHours: typeof body.openingHours === "string" ? body.openingHours.trim() : current.openingHours,
      taxRatePercent: typeof body.taxRatePercent === "number" ? body.taxRatePercent : current.taxRatePercent,
      serviceChargePercent:
        typeof body.serviceChargePercent === "number"
          ? body.serviceChargePercent
          : current.serviceChargePercent,
      autoConfirmReservations:
        typeof body.autoConfirmReservations === "boolean"
          ? body.autoConfirmReservations
          : current.autoConfirmReservations,
      enableQrOrdering:
        typeof body.enableQrOrdering === "boolean"
          ? body.enableQrOrdering
          : current.enableQrOrdering,
      enableAiConcierge:
        typeof body.enableAiConcierge === "boolean"
          ? body.enableAiConcierge
          : current.enableAiConcierge,
      enableLoyaltyPoints:
        typeof body.enableLoyaltyPoints === "boolean"
          ? body.enableLoyaltyPoints
          : current.enableLoyaltyPoints,
      updatedAt: new Date().toISOString(),
    };
    await writeAdminSettings(updated);
    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
