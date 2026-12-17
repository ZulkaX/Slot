import type { SymbolId } from "../game/types";

// Kõik mängus kasutatavad pildifailid asuvad public/assets kaustas.
export const ASSET_BY_ID: Record<SymbolId, string> = {
  crown: "01_amethyst_high.webp",
  diamond: "02_sapphire_high.webp",
  ruby: "03_ruby_high.webp",
  sapphire: "04_emerald_high.webp",
  amethyst: "05_citrine_high.webp",
  ace: "06_blue_gem_low.webp",
  king: "07_red_gem_low.webp",
  queen: "08_green_gem_low.webp",
  jack: "09_citrine_low.webp",
  ten: "10_clear_quartz_low.webp",
  nine: "11_amethyst_geode_low.webp",
  wild: "Glowing Wild Purple Crystal Emblem.webp",
};

export const SCATTER_ASSET = "Glowing Crystal Scatter Emblem.webp";
export const BACKGROUND_ASSET = "Mystic Crystal Cave Backdrop.webp";
