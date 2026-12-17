import type { SymbolId } from "../game/types";

// Kõik mängus kasutatavad pildifailid asuvad public/assets kaustas.
export const ASSET_BY_ID: Record<SymbolId, string> = {
  crown: "01_amethyst_high.png",
  diamond: "02_sapphire_high.png",
  ruby: "03_ruby_high.png",
  sapphire: "04_emerald_high.png",
  amethyst: "05_citrine_high.png",
  ace: "06_blue_gem_low.png",
  king: "07_red_gem_low.png",
  queen: "08_green_gem_low.png",
  jack: "09_citrine_low.png",
  ten: "10_clear_quartz_low.png",
  nine: "11_amethyst_geode_low.png",
  wild: "Glowing Wild Purple Crystal Emblem.webp",
  scatter: "Glowing Crystal Scatter Emblem.webp",
};

export const SCATTER_ASSET = "Glowing Crystal Scatter Emblem.webp";
export const BACKGROUND_ASSET = "Mystic Crystal Cave Backdrop.webp";

export const BONUS_BACKGROUND_ASSET = "Radiant Crystal Cave Lake.png";
export const BONUS_MULTIPLIER_ASSETS: Record<number, string> = {
  1: "01_1x.png",
  2: "02_2x.png",
  3: "03_3x.png",
  5: "04_5x.png",
  10: "05_10x.png",
  25: "06_25x.png",
  50: "07_50x.png",
  100: "08_100x.png",
  150: "09_150x.png",
  250: "10_250x.png",
};
