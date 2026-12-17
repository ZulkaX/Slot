# SLOT — 6×6 Ways Demo

A browser-based slot prototype built with TypeScript, React and Vite.

## Features

- 6 reels × 6 rows
- 11 regular symbols: 5 high-value and 6 low-value
- Wild symbol with a random 2×–5× multiplier
- Ways wins calculated from left to right, beginning on reel one
- €100 demo balance and adjustable €0.20–€5.00 bet
- Responsive desktop and mobile layout

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Game configuration

Symbol weights and the prototype paytable are in `src/game.ts`. This is a demo implementation: the paytable and symbol weights are initial tuning values, not a mathematically certified RTP model. No real-money wagering or payment processing is included.
