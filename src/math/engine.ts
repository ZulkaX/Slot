import { GAME_SETTINGS } from "../config/gameConfig";
import { SYMBOLS } from "../game/symbols";
import type { GameSymbol, SpinResult, SymbolId, Win } from "../game/types";
import { PAYTABLE } from "./paytable";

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
  // Võrgustik salvestatakse veergudena, et võiduteid kontrollida vasakult paremale.
  return Array.from({ length: GAME_SETTINGS.columns }, () =>
    Array.from({ length: GAME_SETTINGS.rows }, () => pickSymbol()),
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
      else if (cell.id === "wild") walk(reel + 1, runningMultiplier * (cell.wildMultiplier ?? 2));
    }
  };
  walk(0, 1);
  return { ways, multiplierWays };
}

export function evaluateGrid(grid: GameSymbol[][], bet: number): SpinResult {
  const wins: Win[] = [];
  for (const symbol of SYMBOLS.filter((item) => item.tier !== "wild")) {
    let reels = 0;
    for (let column = 0; column < GAME_SETTINGS.columns; column += 1) {
      if (grid[column].some((cell) => cell.id === symbol.id || cell.id === "wild")) reels += 1;
      else break;
    }
    if (reels < 3) continue;
    const pay = PAYTABLE[symbol.id]?.[reels] ?? 0;
    if (pay <= 0) continue;
    const { ways, multiplierWays } = countWaysAndMultiplier(grid, symbol.id, reels);
    if (ways === 0) continue;
    wins.push({ symbol: symbol.id, reels, ways, multiplierWays, payout: bet * pay * multiplierWays });
  }
  return { grid, wins, totalWin: wins.reduce((sum, win) => sum + win.payout, 0) };
}

export function spinGame(bet: number): SpinResult {
  return evaluateGrid(createGrid(), bet);
}
