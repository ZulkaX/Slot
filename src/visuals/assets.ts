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
};

export const SCATTER_ASSET = "Glowing Crystal Scatter Emblem.webp";
export const BACKGROUND_ASSET = "Mystic Crystal Cave Backdrop.webp";
