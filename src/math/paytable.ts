import type { SymbolId } from "../game/types";

// Väljamaksed panuse kordajatena. Võit algab neljalt järjestikuselt rullilt.
export const PAYTABLE: Partial<Record<SymbolId, Record<number, number>>> = {
  crown: { 4: 2.5, 5: 6, 6: 18 },
  diamond: { 4: 2, 5: 5, 6: 14 },
  ruby: { 4: 1.8, 5: 4, 6: 10 },
  sapphire: { 4: 1.5, 5: 3.5, 6: 8 },
  amethyst: { 4: 1.2, 5: 3, 6: 7 },
  ace: { 4: 0.48, 5: 1.03, 6: 2.06 },
  king: { 4: 0.41, 5: 0.89, 6: 1.78 },
  queen: { 4: 0.34, 5: 0.75, 6: 1.51 },
  jack: { 4: 0.27, 5: 0.62, 6: 1.23 },
  ten: { 4: 0.24, 5: 0.51, 6: 1.03 },
  nine: { 4: 0.21, 5: 0.45, 6: 0.89 },
};
