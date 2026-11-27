import { getProductPrice, getProductStock, isStorefrontProductComplete, type Product } from "./catalog";

export const GUIDE_PROFILES = [
  { id: "decor", name: "Decor", category: "Decorativă" },
  { id: "figurine", name: "Figurine", category: "Figurină" },
  { id: "recipient", name: "Recipiente", category: "Recipient" },
] as const;

export const GUIDE_RECOMMENDATION_LIMIT = 3;
export const GUIDE_MIN_PRODUCTS = 3;

export type GuideProfileId = (typeof GUIDE_PROFILES)[number]["id"];
export type ScentGuideSettings = {
  enabled: boolean;
  questions: { title: string; options: Record<GuideProfileId, string> }[];
  recommendations: Record<GuideProfileId, string[]>;
};

export const defaultScentGuideSettings: ScentGuideSettings = {
  enabled: true,
  questions: [
    {
      title: "Unde ai vrea să așezi lumânarea?",
      options: { decor: "În aranjamentul de pe masă", figurine: "Într-un colț cu decorațiuni jucăușe", recipient: "Lângă locul meu de relaxare" },
    },
    {
      title: "Ce formă îți place cel mai mult?",
      options: { decor: "O formă sculptată", figurine: "O figurină cu personalitate", recipient: "O lumânare în recipient" },
    },
    {
      title: "Ce atmosferă vrei să creezi?",
      options: { decor: "Un decor care atrage privirea", figurine: "Un colț vesel și colorat", recipient: "O lumină caldă pentru o seară liniștită" },
    },
  ],
  recommendations: { decor: [], figurine: [], recipient: [] },
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function boundedText(value: unknown, fallback: string, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) || fallback : fallback;
}

function orderedSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result = new Set<string>();
  for (const candidate of value) {
    if (typeof candidate !== "string") continue;
    const slug = candidate.trim();
    if (slug.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) result.add(slug);
    if (result.size === GUIDE_RECOMMENDATION_LIMIT) break;
  }
  return [...result];
}

export function normalizeScentGuideSettings(value: unknown): ScentGuideSettings {
  const source = record(value);
  const questions = Array.isArray(source.questions) ? source.questions : [];
  const recommendations = record(source.recommendations);
  return {
    enabled: source.enabled !== false,
    questions: defaultScentGuideSettings.questions.map((defaults, index) => {
      const question = record(questions[index]);
      const options = record(question.options);
      return {
        title: boundedText(question.title, defaults.title, 140),
        options: {
          decor: boundedText(options.decor, defaults.options.decor, 140),
          figurine: boundedText(options.figurine, defaults.options.figurine, 140),
          recipient: boundedText(options.recipient, defaults.options.recipient, 140),
        },
      };
    }),
    recommendations: {
      decor: orderedSlugs(recommendations.decor),
      figurine: orderedSlugs(recommendations.figurine),
      recipient: orderedSlugs(recommendations.recipient),
    },
  };
}

export function isGuideCatalogProduct(product: Product) {
  return product.status === "published" && isStorefrontProductComplete(product);
}

export function isGuideProductInStock(product: Product) {
  const canBuy = (variantId?: string) =>
    (getProductPrice(product, variantId) ?? 0) > 0 && getProductStock(product, variantId) > 0;
  return product.variants?.length
    ? product.variants.some((variant) => canBuy(variant.id))
    : canBuy();
}

export function getGuideProducts(products: Product[]) {
  return products.filter((product) => isGuideCatalogProduct(product) && isGuideProductInStock(product));
}

export function canShowScentGuide(settings: ScentGuideSettings, products: Product[]) {
  return settings.enabled && getGuideProducts(products).length >= GUIDE_MIN_PRODUCTS;
}

export function recommendGuideProduct(
  settings: ScentGuideSettings,
  products: Product[],
  answers: GuideProfileId[],
) {
  const available = getGuideProducts(products);
  const counts = GUIDE_PROFILES.map(({ id }) => answers.filter((answer) => answer === id).length);
  const maxScore = Math.max(...counts);
  const firstBest = GUIDE_PROFILES[counts.indexOf(maxScore)];
  const shape = GUIDE_PROFILES.find((profile, index) => profile.id === answers[1] && counts[index] === maxScore);
  const best = shape ?? firstBest;

  for (const slug of settings.recommendations[best.id]) {
    const product = available.find((candidate) => candidate.slug === slug);
    if (product) return { product, alternative: false };
  }
  const similar = available.find((product) => product.category === best.category);
  return similar ? { product: similar, alternative: false } : { product: available[0], alternative: true };
}
