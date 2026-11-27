"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product } from "../lib/catalog";
import { GUIDE_PROFILES, recommendGuideProduct, type GuideProfileId, type ScentGuideSettings } from "../lib/scent-guide";
import { ArrowIcon } from "./icons";

export function ScentQuiz({ products, settings }: { products: Product[]; settings: ScentGuideSettings }) {
  const [answers, setAnswers] = useState<GuideProfileId[]>([]);
  const { questions } = settings;
  const step = answers.length;

  if (step >= questions.length) {
    const { product, alternative } = recommendGuideProduct(settings, products, answers);

    if (!product) {
      return (
        <div className="quiz-result">
          <p className="eyebrow eyebrow--gold">Ghid în pregătire</p>
          <h1>Mai adăugăm câteva produse.</h1>
          <p>Revino după completarea colecției sau vezi modelele disponibile acum.</p>
          <Link className="button button--primary" href="/lumanari">
            Vezi lumânările <ArrowIcon />
          </Link>
        </div>
      );
    }

    return (
      <div className="quiz-result">
        <p className="eyebrow eyebrow--gold">{alternative ? "O alternativă disponibilă" : "Potrivirea ta"}</p>
        <h1>{product.name}</h1>
        <p>{product.description}</p>
        <div className="quiz-result__notes">{product.details.map((detail) => <span key={detail}>{detail}</span>)}</div>
        <Link className="button button--primary" href={`/lumanari/${product.slug}`}>Descoperă lumânarea <ArrowIcon /></Link>
        <button type="button" className="text-link" onClick={() => setAnswers([])}>Reia ghidul</button>
      </div>
    );
  }

  const question = questions[step];
  return (
    <div className="quiz-card">
      <div
        className="quiz-progress"
        role="progressbar"
        aria-label="Progresul ghidului"
        aria-valuemin={1}
        aria-valuemax={questions.length}
        aria-valuenow={step + 1}
      >
        <span style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
      </div>
      <p className="eyebrow">Întrebarea {step + 1} din {questions.length}</p>
      <h1>{question.title}</h1>
      <div className="quiz-options">
        {GUIDE_PROFILES.map(({ id }) => (
          <button type="button" key={id} onClick={() => setAnswers((current) => current.length === step ? [...current, id] : current)}>
            <span>{question.options[id]}</span><ArrowIcon />
          </button>
        ))}
      </div>
    </div>
  );
}
