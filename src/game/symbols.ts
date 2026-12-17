import type { SymbolId } from "./types";

export const SYMBOLS: {
  id: SymbolId;
  name: string;
  glyph: string;
  tier: "high" | "low" | "wild" | "scatter";
  weight: number;
}[] = [
  { id: "crown", name: "Amethyst", glyph: "♛", tier: "high", weight: 5 },
  { id: "diamond", name: "Sapphire", glyph: "◆", tier: "high", weight: 6 },
  { id: "ruby", name: "Ruby", glyph: "✦", tier: "high", weight: 6 },
  { id: "sapphire", name: "Emerald", glyph: "✧", tier: "high", weight: 7 },
  { id: "amethyst", name: "Citrine", glyph: "✥", tier: "high", weight: 7 },
  { id: "ace", name: "Blue Crystal", glyph: "A", tier: "low", weight: 12 },
  { id: "king", name: "Red Crystal", glyph: "K", tier: "low", weight: 12 },
  { id: "queen", name: "Green Crystal", glyph: "Q", tier: "low", weight: 12 },
  { id: "jack", name: "Tsitriin", glyph: "J", tier: "low", weight: 12 },
  { id: "ten", name: "Quartz", glyph: "10", tier: "low", weight: 12 },
  { id: "nine", name: "Amethyst Geode", glyph: "9", tier: "low", weight: 12 },
  { id: "wild", name: "WILD", glyph: "W", tier: "wild", weight: 0.1 },
  { id: "scatter", name: "SCATTER", glyph: "✧", tier: "scatter", weight: 1.34351 },
];
