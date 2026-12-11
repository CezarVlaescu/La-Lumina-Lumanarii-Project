import "server-only";
import { emptyPromotions, parsePromotionSettings } from "./promotions";
import { readStoreSetting, writeStoreSetting } from "./settings-repository";

const KEY = "promotions";

export async function getPromotionSettings() {
  return parsePromotionSettings(await readStoreSetting(KEY, emptyPromotions));
}

export async function savePromotionSettings(value: unknown) {
  return writeStoreSetting(KEY, parsePromotionSettings(value));
}
