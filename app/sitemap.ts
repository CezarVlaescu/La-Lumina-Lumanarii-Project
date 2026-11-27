import type { MetadataRoute } from "next";
import { getStoreProducts } from "./lib/catalog-repository";
import { canShowScentGuide } from "./lib/scent-guide";
import { getScentGuideSettings } from "./lib/scent-guide-repository";
import { absoluteSiteUrl } from "./lib/site-config";

export const dynamic = "force-dynamic";

const staticRoutes = [
  "/",
  "/lumanari",
  "/colectii",
  "/creeaza-ti-lumanarea",
  "/poveste",
  "/ingrijire",
  "/contact",
  "/livrare-retur",
  "/termeni",
  "/confidentialitate",
  "/cookie-uri",
  "/formular-retragere",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, guide] = await Promise.all([getStoreProducts(), getScentGuideSettings()]);
  const routes = canShowScentGuide(guide, products)
    ? [...staticRoutes, "/ghid-parfum"]
    : staticRoutes;
  return [
    ...routes.map((route) => ({
      url: absoluteSiteUrl(route),
      changeFrequency: route === "/" ? "weekly" as const : "monthly" as const,
      priority: route === "/" ? 1 : route === "/lumanari" ? 0.9 : 0.6,
    })),
    ...products.map((product) => ({
      url: absoluteSiteUrl(`/lumanari/${product.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
