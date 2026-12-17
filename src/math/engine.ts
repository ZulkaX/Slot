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

function matchingCellsOnReel(reel: GameSymbol[], symbol: SymbolId): GameSymbol[] {
  return reel.filter((cell) => cell.id === symbol || cell.id === "wild");
}

function evaluateWins(grid: GameSymbol[][], bet: number): Win[] {
  const wins: Win[] = [];
  for (const symbol of SYMBOLS.filter((item) => item.tier !== "wild" && item.tier !== "scatter")) {
    // Count consecutive matching reels from the left. A reel matches when it
    // contains the paying symbol or at least one WILD.
    const matchingByReel: GameSymbol[][] = [];
    for (let reelIndex = 0; reelIndex < GAME_SETTINGS.columns; reelIndex += 1) {
      const matchingCells = matchingCellsOnReel(grid[reelIndex] ?? [], symbol.id);
      if (matchingCells.length === 0) break;
      matchingByReel.push(matchingCells);
    }

    const reels = matchingByReel.length;
    if (reels < 4) continue;
    const pay = PAYTABLE[symbol.id]?.[reels] ?? 0;
    if (pay <= 0) continue;

    // Every matching symbol (and WILD) on each consecutive reel creates
    // another way. Multiplying the per-reel counts includes every combination.
    const ways = matchingByReel.reduce((total, cells) => total * cells.length, 1);
    if (ways > 0) {
      wins.push({ symbol: symbol.id, reels, ways, multiplierWays: ways, payout: bet * pay * ways });
    }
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
