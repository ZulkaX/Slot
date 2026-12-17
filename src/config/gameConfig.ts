// Mängu üldseaded. Muuda siin panuseid, algsaldot ja laua suurust.
export const GAME_SETTINGS = {
  columns: 6,
  rows: 5,
  startingBalance: 100,
  minBet: 0.2,
  maxBet: 5,
  defaultBet: 0.2,
  betStep: 0.2,
  spinAnimationMs: 650,
} as const;
