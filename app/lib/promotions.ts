import { getProductCompareAtPrice, getProductPrice, type Product } from "./catalog";

type Rule = { percent: number; enabled: boolean; endsOn: string };
export type AutomaticPromotion = Rule & { productSlug: string };
export type PromoCode = Rule & { code: string; scope: "cart" | "products"; productSlugs: string[] };
export type PromotionSettings = { automatic: AutomaticPromotion[]; coupons: PromoCode[] };
export type PromotionQuote = { subtotalCents: number; discountCents: number };

export const emptyPromotions: PromotionSettings = { automatic: [], coupons: [] };
export const PROMOTION_LIMIT = 40;
const shopDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" });

export function normalizePromoCode(value: unknown) {
  if (typeof value !== "string") return "";
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code) ? code : "";
}

function isSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function parseRule(row: Record<string, unknown>): Rule {
  const { percent, enabled, endsOn } = row;
  if (typeof percent !== "number" || !Number.isInteger(percent) || percent < 1 || percent > 80 || typeof enabled !== "boolean") {
    throw new Error("Reducerea trebuie să fie un procent întreg între 1 și 80.");
  }
  if (typeof endsOn !== "string" || (endsOn !== "" && (
    !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) ||
    !Number.isFinite(Date.parse(endsOn)) ||
    new Date(endsOn).toISOString().slice(0, 10) !== endsOn
  ))) throw new Error("Data de expirare nu este validă.");
  return { percent, enabled, endsOn };
}

function rules(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length > PROMOTION_LIMIT ||
      value.some((entry) => !entry || typeof entry !== "object" || Array.isArray(entry))) {
    throw new Error("Lista de reduceri nu este validă.");
  }
  return value;
}

export function parsePromotionSettings(value: unknown): PromotionSettings {
  if (!value || typeof value !== "object") throw new Error("Setările lipsesc.");
  const raw = value as Record<string, unknown>;
  const automatic = rules(raw.automatic).map((row): AutomaticPromotion => {
    if (!isSlug(row.productSlug)) throw new Error("Alege un produs pentru fiecare reducere automată.");
    return { ...parseRule(row), productSlug: row.productSlug };
  });
  const coupons = rules(raw.coupons).map((row): PromoCode => {
    const code = normalizePromoCode(row.code);
    if (!code) throw new Error("Codul trebuie să aibă 3–32 de caractere: litere, cifre, cratimă sau underscore.");
    if (row.scope !== "cart" && row.scope !== "products") throw new Error("Alege unde se aplică codul.");
    const productSlugs = row.scope === "products"
      ? Array.isArray(row.productSlugs) ? [...new Set(row.productSlugs.filter(isSlug))] : []
      : [];
    if (row.scope === "products" && (!productSlugs.length || productSlugs.length > 200)) {
      throw new Error("Alege între 1 și 200 de produse pentru acest cod.");
    }
    return { ...parseRule(row), code, scope: row.scope, productSlugs };
  });
  if (new Set(automatic.map((rule) => rule.productSlug)).size !== automatic.length) throw new Error("Un produs poate avea o singură reducere automată.");
  if (new Set(coupons.map((rule) => rule.code)).size !== coupons.length) throw new Error("Codurile trebuie să fie unice.");
  return { automatic, coupons };
}

function active(rule: Rule, today: string) {
  return rule.enabled && (!rule.endsOn || rule.endsOn >= today);
}

export function cents(amount: number) {
  return Math.round(amount * 100);
}

export function automaticPromotionFor<T extends Product>(product: T, settings: PromotionSettings, now = new Date()): T {
  const rule = settings.automatic.find((entry) => entry.productSlug === product.slug);
  if (!rule || !active(rule, shopDate.format(now))) return product;
  // Keep the advertised weekly offer when it is already applied.
  const variants = product.variants ?? [];
  if ([undefined, ...variants.map((variant) => variant.id)].some((id) =>
    (getProductCompareAtPrice(product, id) ?? 0) > (getProductPrice(product, id) ?? 0),
  )) return product;
  const lower = (price: number | null | undefined) => price == null || price <= 0
    ? price : Math.max(1, Math.round(cents(price) * (100 - rule.percent) / 100)) / 100;
  return {
    ...product,
    price: lower(product.price) ?? null,
    compareAtPrice: product.price ?? undefined,
    variants: product.variants?.map((variant) => ({
      ...variant,
      price: lower(variant.price),
      compareAtPrice: variant.price ?? undefined,
    })),
  };
}

type PricedLine = { productSlug: string; unitPriceCents: number; quantity: number; couponEligible: boolean };

export function quotePromotion(settings: PromotionSettings, code: string, lines: PricedLine[], now = new Date()): PromotionQuote {
  const coupon = settings.coupons.find((item) => item.code === normalizePromoCode(code));
  if (!coupon || !active(coupon, shopDate.format(now))) throw new Error("Codul de reducere nu este valid sau a expirat.");
  const subtotalCents = lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0);
  const eligible = lines.reduce((total, line) => total + (
    line.couponEligible && (coupon.scope === "cart" || coupon.productSlugs.includes(line.productSlug))
      ? line.unitPriceCents * line.quantity : 0
  ), 0);
  const discountCents = Math.min(eligible - 1, Math.round(eligible * coupon.percent / 100));
  if (discountCents <= 0) throw new Error("Codul nu se aplică produselor din coș.");
  return { subtotalCents, discountCents };
}

export function orderDiscountCents(order: { subtotal: number; shipping: number; total: number }) {
  return Math.max(0, cents(order.subtotal) + cents(order.shipping) - cents(order.total));
}
