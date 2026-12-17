export type SymbolId =
  | "crown" | "diamond" | "ruby" | "sapphire" | "amethyst"
  | "ace" | "king" | "queen" | "jack" | "ten" | "nine" | "wild" | "scatter";
export type GameSymbol = { id: SymbolId; wildMultiplier?: number; instanceId?: number };
export type Win = { symbol: SymbolId; reels: number; ways: number; multiplierWays: number; payout: number };
export type CascadeStep = { grid: GameSymbol[][]; wins: Win[]; totalWin: number };
export type SpinResult = { grid: GameSymbol[][]; wins: Win[]; totalWin: number; cascades: CascadeStep[] };
