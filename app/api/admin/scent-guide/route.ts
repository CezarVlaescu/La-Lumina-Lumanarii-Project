import { NextResponse } from "next/server";
import { getAdminUser } from "../../../lib/admin-auth";
import { isJsonRequestWithinLimit, isSameOriginMutation } from "../../../lib/request-security";
import { saveScentGuideSettings } from "../../../lib/scent-guide-repository";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Neautorizat." }, { status: 401 });
  }
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Originea cererii nu este acceptată." }, { status: 403 });
  }
  const size = isJsonRequestWithinLimit(request, 16_000);
  if (!size.ok) {
    return NextResponse.json({ error: size.error }, { status: size.status });
  }

  const body = await request.json().catch(() => null);
  const data = body && typeof body === "object" && !Array.isArray(body)
    ? body as Record<string, unknown>
    : {};
  if (typeof data.enabled !== "boolean" || !Array.isArray(data.questions) ||
      !data.recommendations || typeof data.recommendations !== "object" || Array.isArray(data.recommendations)) {
    return NextResponse.json({ error: "Setările ghidului nu sunt valide." }, { status: 400 });
  }
  try {
    return NextResponse.json({ settings: await saveScentGuideSettings(data) });
  } catch {
    return NextResponse.json({ error: "Setările ghidului nu au putut fi salvate." }, { status: 500 });
  }
}
