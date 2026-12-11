"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Product } from "../lib/catalog";
import {
  PROMOTION_LIMIT, type AutomaticPromotion, type PromoCode, type PromotionSettings,
} from "../lib/promotions";

type Rule = Pick<AutomaticPromotion, "percent" | "enabled" | "endsOn">;

function RuleFields({ rule, onChange }: { rule: Rule; onChange: (patch: Partial<Rule>) => void }) {
  return (
    <>
      <label className="admin-field">
        <span>Reducere (%)</span>
        <input type="number" min={1} max={80} required value={rule.percent || ""} onChange={(event) => onChange({ percent: Number(event.target.value) })} />
      </label>
      <label className="admin-field">
        <span>Ultima zi de valabilitate (opțional)</span>
        <input type="date" value={rule.endsOn} onChange={(event) => onChange({ endsOn: event.target.value })} />
      </label>
      <label className="admin-shipping-toggle">
        <input type="checkbox" checked={rule.enabled} onChange={(event) => onChange({ enabled: event.target.checked })} />
        <span>Activă</span>
      </label>
    </>
  );
}

export function AdminPromotions({ products }: { products: Product[] }) {
  const [settings, setSettings] = useState<PromotionSettings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const catalog = products.filter((product) => product.status === "published");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/admin/promotions", { cache: "no-store", signal: controller.signal }).then(async (response) => {
      const data = await response.json() as { settings?: PromotionSettings };
      if (!response.ok || !data.settings) throw new Error();
      if (!controller.signal.aborted) setSettings(data.settings);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Nu am putut încărca reducerile. Reîncarcă pagina.");
    });
    return () => controller.abort();
  }, []);

  function change<K extends keyof PromotionSettings>(key: K, update: (rows: PromotionSettings[K]) => PromotionSettings[K]) {
    setSettings((current) => current && ({ ...current, [key]: update(current[key]) }));
    setNotice("");
  }
  const updateAutomatic = (index: number, patch: Partial<AutomaticPromotion>) =>
    change("automatic", (rows) => rows.map((rule, position) => position === index ? { ...rule, ...patch } : rule));
  const updateCoupon = (index: number, patch: Partial<PromoCode>) =>
    change("coupons", (rows) => rows.map((rule, position) => position === index ? { ...rule, ...patch } : rule));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/promotions", {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(settings),
      });
      const data = await response.json() as { settings?: PromotionSettings; error?: string };
      if (!response.ok || !data.settings) throw new Error(data.error ?? "Nu am putut salva reducerile.");
      setSettings(data.settings);
      setNotice("Reducerile au fost salvate.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Nu am putut salva reducerile.");
    } finally { setSaving(false); }
  }

  if (!settings) return <p role={error ? "alert" : "status"}>{error || "Se încarcă reducerile…"}</p>;

  return (
    <form className="admin-homepage-settings" onSubmit={save}>
      <div className="admin-infrastructure__hero">
        <div>
          <p className="eyebrow eyebrow--gold">Promoții</p>
          <h2>Reduceri în magazin</h2>
          <p>Un singur cod per comandă. Codurile nu reduc transportul și nu se aplică produselor deja reduse sau personalizate.</p>
        </div>
        <button className="admin-primary" type="submit" disabled={saving}>{saving ? "Se salvează…" : "Salvează reducerile"}</button>
      </div>
      {notice && <p className="admin-alert admin-alert--success" role="status">{notice}</p>}
      {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
      <section className="admin-panel">
        <div className="admin-panel__heading">
          <div><p>Fără cod</p><h2>Reduceri automate</h2></div>
          <button type="button" disabled={saving || settings.automatic.length >= PROMOTION_LIMIT}
            onClick={() => change("automatic", (rows) => [...rows, { productSlug: "", percent: 10, enabled: false, endsOn: "" }])}>+ Reducere</button>
        </div>
        <p>Prețul nou apare direct pe produs. Oferta săptămânii are prioritate dacă vizează același produs.</p>
        <p>Prețul tăiat este prețul de catalog. Verifică dacă acesta este prețul anterior aplicabil înainte de a activa reducerea; magazinul nu calculează istoricul de preț.</p>
        {settings.automatic.map((rule, index) => (
          <fieldset className="admin-promo-rule admin-form-grid" key={index} disabled={saving}>
            <legend>Reducere automată {index + 1}</legend>
            <label className="admin-field">
              <span>Produs</span>
              <select required value={rule.productSlug} onChange={(event) => updateAutomatic(index, { productSlug: event.target.value })}>
                <option value="">Alege produsul</option>
                {rule.productSlug && !catalog.some((product) => product.slug === rule.productSlug) &&
                  <option value={rule.productSlug}>{rule.productSlug} · indisponibil</option>}
                {catalog.map((product) => <option key={product.slug} value={product.slug}>{product.name}</option>)}
              </select>
            </label>
            <RuleFields rule={rule} onChange={(patch) => updateAutomatic(index, patch)} />
            <button type="button" className="text-link" onClick={() => change("automatic", (rows) => rows.filter((_, position) => position !== index))}>Elimină reducerea</button>
          </fieldset>
        ))}
      </section>
      <section className="admin-panel">
        <div className="admin-panel__heading">
          <div><p>În coș</p><h2>Coduri promoționale</h2></div>
          <button type="button" disabled={saving || settings.coupons.length >= PROMOTION_LIMIT} onClick={() =>
            change("coupons", (rows) => [...rows, { code: "", percent: 10, enabled: true, endsOn: "", scope: "cart", productSlugs: [] }])}>+ Cod</button>
        </div>
        {settings.coupons.map((rule, index) => (
          <fieldset className="admin-promo-rule admin-form-grid" key={index} disabled={saving}>
            <legend>Cod promoțional {index + 1}</legend>
            <label className="admin-field">
              <span>Cod</span>
              <input required minLength={3} maxLength={32} placeholder="CRACIUN10" value={rule.code}
                onChange={(event) => updateCoupon(index, { code: event.target.value.toUpperCase() })} />
            </label>
            <label className="admin-field">
              <span>Se aplică la</span>
              <select value={rule.scope} onChange={(event) => updateCoupon(index, { scope: event.target.value === "products" ? "products" : "cart" })}>
                <option value="cart">Toate produsele eligibile</option>
                <option value="products">Doar produsele selectate</option>
              </select>
            </label>
            <RuleFields rule={rule} onChange={(patch) => updateCoupon(index, patch)} />
            {rule.scope === "products" && (
              <details className="admin-field--wide">
                <summary>Produse selectate ({rule.productSlugs.length})</summary>
                <div className="admin-promo-products">
                  {[...catalog.map(({ slug, name }) => ({ slug, name })),
                    ...rule.productSlugs.filter((slug) => !catalog.some((product) => product.slug === slug)).map((slug) => ({ slug, name: `${slug} · indisponibil` })),
                  ].map(({ slug, name }) => (
                    <label className="admin-shipping-toggle" key={slug}>
                      <input type="checkbox" checked={rule.productSlugs.includes(slug)} onChange={(event) => updateCoupon(index, {
                        productSlugs: event.target.checked ? [...rule.productSlugs, slug] : rule.productSlugs.filter((item) => item !== slug),
                      })} />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </details>
            )}
            <button type="button" className="text-link" onClick={() => change("coupons", (rows) => rows.filter((_, position) => position !== index))}>Elimină codul</button>
          </fieldset>
        ))}
        <button className="admin-primary" disabled={saving}>{saving ? "Se salvează…" : "Salvează reducerile"}</button>
      </section>
    </form>
  );
}
