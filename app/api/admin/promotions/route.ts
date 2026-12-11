import { NextResponse } from "next/server";
import { getAdminUser } from "../../../lib/admin-auth";
import { getPromotionSettings, savePromotionSettings } from "../../../lib/promotions-repository";
import { isJsonRequestWithinLimit, isSameOriginMutation } from "../../../lib/request-security";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminUser())) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });
  return NextResponse.json({ settings: await getPromotionSettings() });
}

export async function PUT(request: Request) {
  if (!(await getAdminUser())) return NextResponse.json({ error: "Neautorizat." }, { status: 401 });
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Originea cererii nu este acceptată." }, { status: 403 });
  const check = isJsonRequestWithinLimit(request, 128 * 1024);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
  try {
    return NextResponse.json({ settings: await savePromotionSettings(await request.json()) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({
      error: message.startsWith("Supabase") ? "Nu am putut salva reducerile." : message || "Nu am putut salva reducerile.",
    }, { status: 400 });
  }
}
