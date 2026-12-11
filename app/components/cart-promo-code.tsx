"use client";

import { useEffect, useId, useState } from "react";
import { formatPrice } from "../lib/catalog";
import { normalizePromoCode, type PromotionQuote } from "../lib/promotions";
import { useStore } from "./store-provider";

type QuoteState = { key: string; quote: PromotionQuote | null; error: string };

export function useCartPromoCode() {
  const { cartReady, lines, promoCode, setPromoCode } = useStore();
  const [entry, setEntry] = useState("");
  const [entryError, setEntryError] = useState("");
  const [result, setResult] = useState<QuoteState | null>(null);
  const [revision, setRevision] = useState(0);
  const body = cartReady && promoCode && lines.length ? JSON.stringify({
    code: promoCode,
    lines: lines.map(({ product, variantId, scentId, quantity, customization }) => ({
      productSlug: product.slug, variantId, scentId, quantity, customization,
    })),
  }) : "";
  const key = `${revision}:${body}`;

  useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    void fetch("/api/promotions/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      signal: controller.signal,
      cache: "no-store",
    }).then(async (response) => {
      const data = await response.json() as PromotionQuote & { error?: string };
      if (!response.ok || !Number.isSafeInteger(data.discountCents) || !Number.isSafeInteger(data.subtotalCents)) {
        throw new Error(data.error ?? "Reducerea nu a putut fi verificată.");
      }
      if (!controller.signal.aborted) setResult({ key, quote: data, error: "" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({
        key, quote: null,
        error: error instanceof Error && !(error instanceof TypeError)
          ? error.message : "Nu am putut verifica reducerea. Încearcă din nou.",
      });
    });
    return () => controller.abort();
  }, [body, key]);

  const current = body && result?.key === key ? result : null;
  return {
    code: promoCode,
    entry,
    setEntry: (value: string) => { setEntry(value); setEntryError(""); },
    apply: () => {
      const normalized = normalizePromoCode(entry || promoCode);
      if (!normalized) { setEntryError("Introdu un cod de reducere valid."); return; }
      setEntry("");
      setEntryError("");
      setPromoCode(normalized);
      setRevision((value) => value + 1);
    },
    remove: () => {
      setPromoCode("");
      setEntry("");
      setEntryError("");
      setRevision((value) => value + 1);
    },
    quote: current?.quote ?? null,
    pending: Boolean(body && !current),
    error: entryError || current?.error || "",
  };
}

export function CartPromoCode({ promo, disabled = false }: { promo: ReturnType<typeof useCartPromoCode>; disabled?: boolean }) {
  const id = useId();
  return (
    <section className="cart-promo-code" aria-label="Cod de reducere">
      <label htmlFor={id}>Cod de reducere</label>
      <input id={id} type="text" maxLength={32} placeholder={promo.code || "Ex. CRACIUN10"}
        autoComplete="off" autoCapitalize="characters" spellCheck={false}
        value={promo.entry} disabled={disabled}
        onChange={(event) => promo.setEntry(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (!disabled && !promo.pending) promo.apply();
        }}
      />
      <button className="text-link" type="button" disabled={disabled || promo.pending} onClick={promo.apply}>Aplică</button>
      {promo.code && <button className="text-link" type="button" disabled={disabled} onClick={promo.remove}>Elimină codul</button>}
      {promo.pending && <p role="status">Verificăm codul…</p>}
      {promo.quote && <p role="status">{promo.code} aplicat: −{formatPrice(promo.quote.discountCents / 100)}</p>}
      {promo.error && <p role="alert">{promo.error}</p>}
    </section>
  );
}
