import { GAME_SETTINGS } from "../config/gameConfig";
import { SYMBOLS } from "../game/symbols";
import type { CascadeStep, GameSymbol, SpinResult, SymbolId, Win } from "../game/types";
import { PAYTABLE } from "./paytable";

let nextCellInstanceId = 0;

const pickSymbol = (): GameSymbol => {
  const totalWeight = SYMBOLS.reduce((sum, symbol) => sum + symbol.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const symbol of SYMBOLS) {
    roll -= symbol.weight;
    if (roll <= 0) return { id: symbol.id, instanceId: ++nextCellInstanceId };
  }
  return { id: "nine", instanceId: ++nextCellInstanceId };
};

export function createGrid(): GameSymbol[][] {
  return Array.from({ length: GAME_SETTINGS.columns }, () =>
    Array.from({ length: GAME_SETTINGS.rows }, () => pickSymbol()),
  );
}

function countWaysAndMultiplier(grid: GameSymbol[][], symbol: SymbolId, reelCount: number) {
  let ways = 0;
  const walk = (reel: number) => {
    if (reel === reelCount) { ways += 1; return; }
    for (const cell of grid[reel]) {
      if (cell.id === symbol || cell.id === "wild") walk(reel + 1);
    }
  };
  walk(0);
  return { ways, multiplierWays: ways };
}

function evaluateWins(grid: GameSymbol[][], bet: number): Win[] {
  const wins: Win[] = [];
  for (const symbol of SYMBOLS.filter((item) => item.tier !== "wild" && item.tier !== "scatter")) {
    let reels = 0;
    for (let column = 0; column < GAME_SETTINGS.columns; column += 1) {
      if (grid[column].some((cell) => cell.id === symbol.id || cell.id === "wild")) reels += 1;
      else break;
    }
    if (reels < 4) continue;
    const pay = PAYTABLE[symbol.id]?.[reels] ?? 0;
    if (pay <= 0) continue;
    const { ways, multiplierWays } = countWaysAndMultiplier(grid, symbol.id, reels);
    if (ways > 0) wins.push({ symbol: symbol.id, reels, ways, multiplierWays, payout: bet * pay * multiplierWays });
  }
  return wins;
}

function removeWinningSymbols(grid: GameSymbol[][], wins: Win[]): GameSymbol[][] {
  const removals = grid.map((column) => column.map(() => false));
  for (const win of wins) {
    for (let reel = 0; reel < win.reels; reel += 1) {
      for (let row = 0; row < grid[reel].length; row += 1) {
        const cell = grid[reel][row];
        if (cell.id === win.symbol || cell.id === "wild") removals[reel][row] = true;
      }
    }
  }
  return grid.map((column, reel) => {
    const survivors = column.filter((_, row) => !removals[reel][row]);
    const incoming = Array.from({ length: column.length - survivors.length }, () => pickSymbol());
    return [...incoming, ...survivors];
  });
}

export function evaluateGrid(grid: GameSymbol[][], bet: number): SpinResult {
  const wins = evaluateWins(grid, bet);
  let remaining = Math.max(0, bet * 5000);
  for (const win of wins) {
    win.payout = Math.min(win.payout, remaining);
    remaining = Math.max(0, remaining - win.payout);
  }
  const paidWins = wins.filter((win) => win.payout > 0);
  const totalWin = paidWins.reduce((sum, win) => sum + win.payout, 0);
  return { grid, wins: paidWins, totalWin, cascades: paidWins.length ? [{ grid, wins: paidWins, totalWin }] : [] };
}

export function spinGame(bet: number): SpinResult {
  let grid = createGrid();
  const cascades: CascadeStep[] = [];
  const allWins: Win[] = [];
  let totalWin = 0;
  for (let index = 0; index < 100; index += 1) {
    const wins = evaluateWins(grid, bet);
    if (!wins.length) break;
    let remaining = Math.max(0, bet * 5000 - totalWin);
    for (const win of wins) {
      win.payout = Math.min(win.payout, remaining);
      remaining = Math.max(0, remaining - win.payout);
    }
    const paidWins = wins.filter((win) => win.payout > 0);
    if (!paidWins.length) break;
    const cascadeWin = paidWins.reduce((sum, win) => sum + win.payout, 0);
    cascades.push({ grid, wins: paidWins, totalWin: cascadeWin });
    allWins.push(...paidWins);
    totalWin += cascadeWin;
    if (totalWin >= bet * 5000) break;
    grid = removeWinningSymbols(grid, paidWins);
  }
  return { grid, wins: allWins, totalWin, cascades };
}
