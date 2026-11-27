export const HOMEPAGE_PRODUCT_LIMIT = 3;

export function normalizeHomepageProductSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const slugs = value.flatMap((candidate: unknown) => {
    if (typeof candidate !== "string") return [];
    const slug = candidate.trim();
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 160
      ? [slug]
      : [];
  });
  return [...new Set(slugs)].slice(0, HOMEPAGE_PRODUCT_LIMIT);
}

export function normalizeCollectionSelections(value: unknown) {
  const entries = new Map<string, string[]>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [themeId, rawSlugs] of Object.entries(value)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(themeId) || themeId.length > 40) continue;
      const slugs = normalizeHomepageProductSlugs(rawSlugs);
      if (slugs.length) entries.set(themeId, slugs);
      if (entries.size >= 40) break;
    }
  }
  return Object.fromEntries(entries);
}

export function resolveHomepageProductSelection<T extends { slug: string }>(
  slugs: readonly string[] | undefined,
  eligibleProducts: readonly T[],
): T[] {
  if (!slugs?.length) return [];
  const bySlug = new Map(eligibleProducts.map((product) => [product.slug, product]));
  return normalizeHomepageProductSlugs(slugs).flatMap((slug) => {
    const product = bySlug.get(slug);
    return product ? [product] : [];
  });
}
