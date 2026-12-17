import type { SymbolId } from "../game/types";

// Sümboli väljamaksed rullide arvu järgi. Väärtused on panuse kordajad.
export const PAYTABLE: Partial<Record<SymbolId, Record<number, number>>> = {
  crown: { 3: 1.2, 4: 2.5, 5: 6, 6: 18 },
  diamond: { 3: 1, 4: 2, 5: 5, 6: 14 },
  ruby: { 3: 0.8, 4: 1.8, 5: 4, 6: 10 },
  sapphire: { 3: 0.7, 4: 1.5, 5: 3.5, 6: 8 },
  amethyst: { 3: 0.6, 4: 1.2, 5: 3, 6: 7 },
  ace: { 3: 0.35, 4: 0.7, 5: 1.5, 6: 3 },
  king: { 3: 0.3, 4: 0.6, 5: 1.3, 6: 2.6 },
  queen: { 3: 0.25, 4: 0.5, 5: 1.1, 6: 2.2 },
  jack: { 3: 0.2, 4: 0.4, 5: 0.9, 6: 1.8 },
  ten: { 3: 0.18, 4: 0.35, 5: 0.75, 6: 1.5 },
  nine: { 3: 0.15, 4: 0.3, 5: 0.65, 6: 1.3 },
};
