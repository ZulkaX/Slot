# SLOT — 6×6 Ways

Crystal-themed slot game demo built with React, TypeScript and Vite.

## Project structure

```text
src/
  config/
    gameConfig.ts       # Starting balance, bet limits, grid size, spin duration
  game/
    types.ts            # Shared TypeScript types
    symbols.ts          # Symbol names, tiers and reel weights
  math/
    paytable.ts         # Symbol payouts by number of reels
    engine.ts           # Random symbol selection, grid generation and win calculation
  visuals/
    assets.ts           # Image filenames used from public/assets
  App.tsx               # Main screen and UI state
  game.ts               # Public exports for game logic
  main.tsx              # React entry point
  styles.css             # Layout, colors, responsive design and animations
public/
  assets/               # Player-supplied WebP images
```

## Where to make changes

- **RTP / payouts:** start with `src/math/paytable.ts` and `src/game/symbols.ts`. Changing weights or payouts changes the theoretical return; recalculate and simulate before treating a value as verified RTP.
- **Spin and win rules:** `src/math/engine.ts`.
- **Balance, bet limits and board size:** `src/config/gameConfig.ts`.
- **Images:** `src/visuals/assets.ts` and the matching files in `public/assets/`.
- **Visual design and mobile layout:** `src/styles.css`.
- **Screen and controls:** `src/App.tsx`.

## Commands

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm run build`

Pushing changes to `main` triggers the connected Vercel production deployment.
