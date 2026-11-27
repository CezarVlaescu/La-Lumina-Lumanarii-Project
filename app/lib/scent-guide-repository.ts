import "server-only";

import { defaultScentGuideSettings, normalizeScentGuideSettings } from "./scent-guide";
import { readStoreSetting, writeStoreSetting } from "./settings-repository";

const SCENT_GUIDE_KEY = "scent-guide";

export async function getScentGuideSettings() {
  return normalizeScentGuideSettings(await readStoreSetting(SCENT_GUIDE_KEY, defaultScentGuideSettings));
}

export async function saveScentGuideSettings(value: unknown) {
  return writeStoreSetting(SCENT_GUIDE_KEY, normalizeScentGuideSettings(value));
}
