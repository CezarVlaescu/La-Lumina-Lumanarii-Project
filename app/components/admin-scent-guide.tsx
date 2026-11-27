"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { Product } from "../lib/catalog";
import {
  GUIDE_PROFILES,
  GUIDE_RECOMMENDATION_LIMIT,
  canShowScentGuide,
  isGuideCatalogProduct,
  isGuideProductInStock,
  type ScentGuideSettings,
} from "../lib/scent-guide";

export function AdminScentGuide({ products, settings, onSave }: {
  products: Product[];
  settings: ScentGuideSettings;
  onSave: (settings: ScentGuideSettings) => void;
}) {
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const catalog = products.filter(isGuideCatalogProduct);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/admin/scent-guide", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json().catch(() => ({})) as { settings?: ScentGuideSettings; error?: string };
      if (!response.ok || !data.settings) {
        throw new Error(data.error ?? "Setările ghidului nu au putut fi salvate.");
      }
      setDraft(data.settings);
      onSave(data.settings);
      setNotice("Ghidul a fost actualizat.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Setările ghidului nu au putut fi salvate.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-homepage-settings" onSubmit={save}>
      <div className="admin-infrastructure__hero">
        <div>
          <p className="eyebrow eyebrow--gold">Ghid de alegere</p>
          <h2>Alege ce recomandă ghidul.</h2>
          <p>Editează întrebările și alege ce produse se potrivesc fiecărui profil.</p>
          <Link className="text-link" href="/ghid-parfum">Vezi ghidul public</Link>
        </div>
        <button className="admin-primary" type="submit" disabled={busy}>
          {busy ? "Se salvează…" : "Salvează ghidul"}
        </button>
      </div>
      {notice && <p className="admin-alert admin-alert--success" role="status">{notice}</p>}
      {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}

      <section className="admin-panel" aria-label="Vizibilitate">
        <label className="admin-shipping-toggle">
          <input type="checkbox" disabled={busy} checked={draft.enabled} onChange={(event) => {
            const enabled = event.target.checked;
            setDraft((current) => ({ ...current, enabled }));
          }} />
          <span><strong>Afișează ghidul în magazin</strong><small>Vizibil când ai cel puțin trei produse publicate și în stoc.</small></span>
        </label>
        {draft.enabled && !canShowScentGuide(draft, catalog) && (
          <p className="admin-collections-panel__intro">Momentan nu sunt suficiente produse disponibile pentru a afișa ghidul.</p>
        )}
      </section>

      {draft.questions.map((question, index) => (
        <section className="admin-panel" key={index} aria-labelledby={`guide-question-${index}`}>
          <div className="admin-panel__heading"><div><p>Întrebări și răspunsuri</p><h2 id={`guide-question-${index}`}>Întrebarea {index + 1}</h2></div></div>
          <div className="admin-form-grid">
            <label className="admin-field admin-field--wide">
              <span>Textul întrebării</span>
              <input value={question.title} maxLength={140} required disabled={busy} onChange={(event) => {
                const title = event.target.value;
                setDraft((current) => ({ ...current, questions: current.questions.map((entry, i) => i === index ? { ...entry, title } : entry) }));
              }} />
            </label>
            {GUIDE_PROFILES.map(({ id, name }) => (
              <label className="admin-field" key={id}>
                <span>Răspuns pentru {name}</span>
                <input value={question.options[id]} maxLength={140} required disabled={busy} onChange={(event) => {
                  const label = event.target.value;
                  setDraft((current) => ({ ...current, questions: current.questions.map((entry, i) => i === index ? { ...entry, options: { ...entry.options, [id]: label } } : entry) }));
                }} />
              </label>
            ))}
          </div>
        </section>
      ))}

      <section className="admin-panel" aria-labelledby="guide-recommendations">
        <div className="admin-panel__heading"><div><p>Rezultatele ghidului</p><h2 id="guide-recommendations">Produse recomandate</h2></div></div>
        <p className="admin-collections-panel__intro">Ghidul încearcă produsele în ordinea aleasă. Dacă toate lipsesc sau sunt epuizate, îți alege automat un produs disponibil din categoria profilului sau, dacă nu există, o alternativă.</p>
        <div className="admin-form-grid">
          {GUIDE_PROFILES.map(({ id, name }) => (
            <fieldset className="admin-field" key={id} disabled={busy}>
              <legend>{name}</legend>
              {Array.from({ length: GUIDE_RECOMMENDATION_LIMIT }, (_, index) => {
                const selected = draft.recommendations[id][index] ?? "";
                return (
                  <label className="admin-field" key={index}>
                    <span>Poziția {index + 1}</span>
                    <select value={selected} disabled={index > draft.recommendations[id].length} onChange={(event) => {
                      const slug = event.target.value;
                      setDraft((current) => {
                        const list = [...current.recommendations[id]];
                        list[index] = slug;
                        return { ...current, recommendations: { ...current.recommendations, [id]: list.filter(Boolean) } };
                      });
                    }}>
                      <option value="">— Niciun produs —</option>
                      {selected && !catalog.some((product) => product.slug === selected) && (
                        <option value={selected} disabled>{selected} · indisponibil</option>
                      )}
                      {catalog.map((product) => (
                        <option value={product.slug} key={product.slug} disabled={product.slug !== selected && draft.recommendations[id].includes(product.slug)}>
                          {product.name}{isGuideProductInStock(product) ? "" : " · stoc epuizat"}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </div>
        <button className="admin-primary" type="submit" disabled={busy}>{busy ? "Se salvează…" : "Salvează ghidul"}</button>
      </section>
    </form>
  );
}
