import type { SymbolId } from "./types";

export const SYMBOLS: {
  id: SymbolId;
  name: string;
  glyph: string;
  tier: "high" | "low" | "wild";
  weight: number;
}[] = [
  { id: "crown", name: "Ametüst", glyph: "♛", tier: "high", weight: 5 },
  { id: "diamond", name: "Safiir", glyph: "◆", tier: "high", weight: 6 },
  { id: "ruby", name: "Rubiin", glyph: "✦", tier: "high", weight: 6 },
  { id: "sapphire", name: "Smaragd", glyph: "✧", tier: "high", weight: 7 },
  { id: "amethyst", name: "Tsitriin", glyph: "✥", tier: "high", weight: 7 },
  { id: "ace", name: "Sinine kristall", glyph: "A", tier: "low", weight: 12 },
  { id: "king", name: "Punane kristall", glyph: "K", tier: "low", weight: 12 },
  { id: "queen", name: "Roheline kristall", glyph: "Q", tier: "low", weight: 12 },
  { id: "jack", name: "Tsitriin", glyph: "J", tier: "low", weight: 12 },
  { id: "ten", name: "Kvarts", glyph: "10", tier: "low", weight: 12 },
  { id: "nine", name: "Ametüsti geood", glyph: "9", tier: "low", weight: 12 },
  { id: "wild", name: "WILD", glyph: "W", tier: "wild", weight: 3 },
];
