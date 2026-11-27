import type { Metadata } from "next";
import Link from "next/link";
import { ScentQuiz } from "../components/scent-quiz";
import { getStoreProducts } from "../lib/catalog-repository";
import { canShowScentGuide, getGuideProducts } from "../lib/scent-guide";
import { getScentGuideSettings } from "../lib/scent-guide-repository";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [products, settings] = await Promise.all([getStoreProducts(), getScentGuideSettings()]);
  const available = canShowScentGuide(settings, products);
  return {
    title: "Ghidul lumânării",
    description:
      "Răspunde la trei întrebări și descoperă o lumânare potrivită decorului tău.",
    alternates: { canonical: "/ghid-parfum" },
    robots: { index: available, follow: available },
  };
}

export default async function ScentGuidePage() {
  const [products, settings] = await Promise.all([getStoreProducts(), getScentGuideSettings()]);
  return (
    <main className="quiz-page">
      <div className="quiz-page__glow" />
      <div className="quiz-page__inner page-shell">
        <div className="breadcrumbs"><Link href="/">Acasă</Link><span>/</span><span>Ghidul lumânării</span></div>
        {canShowScentGuide(settings, products) ? (
          <ScentQuiz products={getGuideProducts(products)} settings={settings} />
        ) : (
          <div className="quiz-result">
            <p className="eyebrow eyebrow--gold">Ghidul lumânării</p>
            <h1>{settings.enabled ? "Mai adăugăm câteva produse." : "Ghidul nu este disponibil momentan."}</h1>
            <p>
              {settings.enabled
                ? "Ghidul va reveni când sunt disponibile suficiente modele pentru o recomandare utilă."
                : "Între timp, poți explora lumânările disponibile în magazin."}
            </p>
            <Link className="button button--primary" href="/lumanari">
              Vezi lumânările disponibile
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

