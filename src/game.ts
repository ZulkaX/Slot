export type SymbolId =
  | "crown"
  | "diamond"
  | "ruby"
  | "sapphire"
  | "amethyst"
  | "ace"
  | "king"
  | "queen"
  | "jack"
  | "ten"
  | "nine"
  | "wild";

export type GameSymbol = {
  id: SymbolId;
  wildMultiplier?: number;
};

export type Win = {
  symbol: SymbolId;
  reels: number;
  ways: number;
  multiplierWays: number;
  payout: number;
};

export type SpinResult = {
  grid: GameSymbol[][];
  wins: Win[];
  totalWin: number;
};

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

const PAYTABLE: Partial<Record<SymbolId, Record<number, number>>> = {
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

const pickSymbol = (): GameSymbol => {
  const totalWeight = SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const symbol of SYMBOLS) {
    roll -= symbol.weight;
    if (roll <= 0) {
      return symbol.id === "wild"
        ? { id: "wild", wildMultiplier: 2 + Math.floor(Math.random() * 4) }
        : { id: symbol.id };
    }
  }
  return { id: "nine" };
};

export function createGrid(): GameSymbol[][] {
  // Grid is stored as columns so ways are evaluated from left to right.
  return Array.from({ length: 6 }, () =>
    Array.from({ length: 6 }, () => pickSymbol()),
  );
}

function countWaysAndMultiplier(
  grid: GameSymbol[][],
  symbol: SymbolId,
  reelCount: number,
): { ways: number; multiplierWays: number } {
  let ways = 0;
  let multiplierWays = 0;

  const walk = (reel: number, runningMultiplier: number) => {
    if (reel === reelCount) {
      ways += 1;
      multiplierWays += runningMultiplier;
      return;
    }

    for (const cell of grid[reel]) {
      if (cell.id === symbol) walk(reel + 1, runningMultiplier);
      else if (cell.id === "wild") {
        walk(reel + 1, runningMultiplier * (cell.wildMultiplier ?? 2));
      }
    }
  };

  walk(0, 1);
  return { ways, multiplierWays };
}

export function evaluateGrid(grid: GameSymbol[][], bet: number): SpinResult {
  const wins: Win[] = [];

  for (const symbol of SYMBOLS.filter((item) => item.tier !== "wild")) {
    let reels = 0;
    for (let column = 0; column < 6; column += 1) {
      if (grid[column].some((cell) => cell.id === symbol.id || cell.id === "wild")) {
        reels += 1;
      } else {
        break;
      }
    }

    if (reels < 3) continue;
    const pay = PAYTABLE[symbol.id]?.[reels] ?? 0;
    if (pay <= 0) continue;

    const { ways, multiplierWays } = countWaysAndMultiplier(grid, symbol.id, reels);
    if (ways === 0) continue;

    wins.push({
      symbol: symbol.id,
      reels,
      ways,
      multiplierWays,
      payout: bet * pay * multiplierWays,
    });
  }

  return {
    grid,
    wins,
    totalWin: wins.reduce((sum, win) => sum + win.payout, 0),
  };
}

export function spinGame(bet: number): SpinResult {
  return evaluateGrid(createGrid(), bet);
}
