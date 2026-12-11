import { NextResponse } from "next/server";
import { parseLines } from "../../../lib/checkout-input";
import { quoteOrderPromotion } from "../../../lib/order-repository";
import { normalizePromoCode } from "../../../lib/promotions";
import { consumeRateLimit, isJsonRequestWithinLimit, isSameOriginMutation } from "../../../lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Originea cererii nu este acceptată." }, { status: 403 });
  const check = isJsonRequestWithinLimit(request, 32 * 1024);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
  try {
    const limit = await consumeRateLimit(request, "promotions-quote", 40, 5 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: "Ai făcut prea multe încercări. Încearcă din nou în câteva minute." }, { status: 429 });
    const body = await request.json() as { code?: unknown; lines?: unknown } | null;
    const code = normalizePromoCode(body?.code);
    if (!code) return NextResponse.json({ error: "Codul de reducere nu este valid." }, { status: 400 });
    return NextResponse.json(await quoteOrderPromotion(code, parseLines(body?.lines)));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({
      error: message.startsWith("Supabase") ? "Nu am putut verifica reducerea momentan." : message || "Nu am putut verifica reducerea momentan.",
    }, { status: 400 });
  }
}
