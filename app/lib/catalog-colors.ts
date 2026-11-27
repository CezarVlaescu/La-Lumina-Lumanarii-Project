import type { CustomizerColor } from "./candle-customizer";

// The colon keeps this ID separate from the slug IDs in the customizer palette.
export const CATALOG_MULTICOLOR: CustomizerColor = {
  id: "catalog:multicolor",
  name: "Multicolor",
  hex: "#d9c3a5",
  enabled: true,
};

export function resolveCatalogSecondaryColor(
  colors: readonly CustomizerColor[],
  colorId?: string,
) {
  if (colorId === CATALOG_MULTICOLOR.id) return CATALOG_MULTICOLOR;
  return colors.find((color) => color.id === colorId);
}

export function catalogColorSwatchStyle(color: CustomizerColor) {
  return color.id === CATALOG_MULTICOLOR.id
    ? { backgroundImage: "linear-gradient(135deg, #c5445f, #eab554, #64a27a, #527ec1, #8d66ae)" }
    : { backgroundColor: color.hex };
}
