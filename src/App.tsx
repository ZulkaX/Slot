import { useMemo, useState, type CSSProperties } from "react";
import { AudioLines, CircleHelp, Coins, Sparkles, Volume2, VolumeX } from "lucide-react";
import { SYMBOLS, spinGame, type GameSymbol, type SpinResult, type SymbolId } from "./game";
import { ASSET_BY_ID, SCATTER_ASSET, BACKGROUND_ASSET } from "./visuals/assets";
import { GAME_SETTINGS } from "./config/gameConfig";
import { PAYTABLE } from "./math/paytable";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const money = (value: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(value);

const initialGrid: GameSymbol[][] = Array.from({ length: GAME_SETTINGS.columns }, (_, col) =>
  Array.from({ length: GAME_SETTINGS.rows }, (_, row) => ({
    id: (["ace", "king", "queen", "jack", "ten", "nine"] as SymbolId[])[(col + row) % 6],
  })),
);

function App() {
  const [balance, setBalance] = useState<number>(GAME_SETTINGS.startingBalance);
  const [bet, setBet] = useState<number>(GAME_SETTINGS.defaultBet);
  const [grid, setGrid] = useState(initialGrid);
  const [lastWin, setLastWin] = useState(0);
  const [winHistory, setWinHistory] = useState<Array<{ symbol: SymbolId; payout: number; reels: number; ways: number }>>([]);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [cascadeCount, setCascadeCount] = useState(0);
  const [tumblePhase, setTumblePhase] = useState<"idle" | "spin-drop" | "win" | "clear" | "drop">("idle");
  const [winningCellIds, setWinningCellIds] = useState<Set<number>>(new Set());
  const [activeWinBadges, setActiveWinBadges] = useState<Array<{ cellId: number; symbol: SymbolId; payout: number; ways: number }>>([]);
  const [dropOffsets, setDropOffsets] = useState<Record<number, number>>({});
  const [muted, setMuted] = useState(true);
  const [showPaytable, setShowPaytable] = useState(false);

  const symbolById = useMemo(
    () => new Map(SYMBOLS.map((symbol) => [symbol.id, symbol])),
    [],
  );

  const runSpin = async () => {
    if (spinning || balance < bet) return;
    setSpinning(true);
    setBalance((value) => Number((value - bet).toFixed(2)));
    setLastWin(0);
    setWinHistory([]);
    setActiveWinBadges([]);
    setCascadeCount(0);
    setTumblePhase("idle");
    setResult(null);

    const next = spinGame(bet);
    const openingGrid = next.cascades[0]?.grid ?? next.grid;
    setGrid(openingGrid);
    setTumblePhase("spin-drop");
    await wait(1900);

    for (let index = 0; index < next.cascades.length; index += 1) {
      const cascade = next.cascades[index];
      const nextGrid = next.cascades[index + 1]?.grid ?? next.grid;
      const winningIds = new Set<number>();
      cascade.grid.forEach((column, colIndex) => column.forEach((cell) => {
        if (cell.instanceId !== undefined && cascade.wins.some((win) =>
          colIndex < win.reels && (cell.id === win.symbol || cell.id === "wild"),
        )) winningIds.add(cell.instanceId);
      }));

      const badges = cascade.wins.flatMap((win) => {
        for (let col = 0; col < win.reels; col += 1) {
          const anchor = cascade.grid[col].find((cell) => cell.id === win.symbol && cell.instanceId !== undefined);
          if (anchor?.instanceId !== undefined) {
            return [{ cellId: anchor.instanceId, symbol: win.symbol, payout: win.payout, ways: win.ways }];
          }
        }
        return [];
      });
      setDropOffsets({});
      setWinningCellIds(winningIds);
      setActiveWinBadges(badges);
      setGrid(cascade.grid);
      setResult({ ...cascade, cascades: next.cascades });
      setWinHistory((history) => [...history, ...cascade.wins.map((win) => ({ symbol: win.symbol, payout: win.payout, reels: win.reels, ways: win.ways }))]);
      setCascadeCount(index + 1);
      setTumblePhase("win");
      await wait(1050);

      setActiveWinBadges([]);
      setTumblePhase("clear");
      setLastWin((value) => Number((value + cascade.totalWin).toFixed(2)));
      setBalance((value) => Number((value + cascade.totalWin).toFixed(2)));
      await wait(520);

      const previousPositions = new Map<number, { col: number; row: number }>();
      cascade.grid.forEach((column, col) => column.forEach((cell, row) => {
        if (cell.instanceId !== undefined) previousPositions.set(cell.instanceId, { col, row });
      }));
      const offsets: Record<number, number> = {};
      nextGrid.forEach((column, col) => column.forEach((cell, row) => {
        if (cell.instanceId === undefined) return;
        const previous = previousPositions.get(cell.instanceId);
        if (!previous || previous.col !== col || previous.row !== row) {
          offsets[cell.instanceId] = previous ? Math.max(1, row - previous.row) : row + 1;
        }
      }));
      setWinningCellIds(new Set());
      setDropOffsets(offsets);
      setGrid(nextGrid);
      setTumblePhase("drop");
      await wait(1250);
      setTumblePhase("idle");
      setDropOffsets({});
    }
    setTumblePhase("idle");
    setWinningCellIds(new Set());
    setActiveWinBadges([]);
    setDropOffsets({});
    setGrid(next.grid);
    setResult(next);
    setSpinning(false);
  };

  const adjustBet = (direction: -1 | 1) => {
    const next = Math.min(GAME_SETTINGS.maxBet, Math.max(GAME_SETTINGS.minBet, Number((bet + direction * GAME_SETTINGS.betStep).toFixed(2))));
    setBet(next);
  };

  return (
    <main className="app-shell" style={{ backgroundImage: `linear-gradient(180deg, rgba(9,8,18,.16), rgba(9,8,18,.42)), url("/assets/${BACKGROUND_ASSET}")` }}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <section className="game-heading" aria-label="Game title">
        <div className="game-heading-kicker"><Sparkles size={14} /> CRYSTAL KINGDOM</div>
        <h1>MYSTIC <span>CRYSTALS</span></h1>
      </section>

      <section className="game-card">
        <div className="board-layout">
        <div className={`reels-wrap ${spinning && tumblePhase === "idle" ? "is-spinning" : ""} ${tumblePhase === "spin-drop" ? "is-spin-dropping" : ""} ${tumblePhase === "win" ? "is-winning" : ""} ${tumblePhase === "clear" ? "is-clearing" : ""} ${tumblePhase === "drop" ? "is-tumbling" : ""}`}>
          <div className="reels-grid">
            {grid.map((column, colIndex) => (
              <div className="reel-column" key={colIndex}>
                {column.map((cell, rowIndex) => {
                  const symbol = symbolById.get(cell.id);
                  const isWild = cell.id === "wild";
                  return (
                    <div
                      className={`symbol-cell ${symbol?.tier ?? "low"} ${isWild ? "wild-cell" : ""} ${cell.instanceId !== undefined && winningCellIds.has(cell.instanceId) ? "win-cell" : ""} ${cell.instanceId !== undefined && dropOffsets[cell.instanceId] !== undefined ? "drop-cell" : ""}`}
                      key={cell.instanceId ?? `initial-${colIndex}-${rowIndex}`}
                      style={tumblePhase === "spin-drop"
                        ? ({ "--spin-delay": `${rowIndex * 145 + colIndex * 35}ms` } as CSSProperties)
                        : cell.instanceId !== undefined && dropOffsets[cell.instanceId] !== undefined
                          ? ({ "--drop-rows": dropOffsets[cell.instanceId] } as CSSProperties)
                          : undefined}
                    >
                      <img className="symbol-art" src={`/assets/${ASSET_BY_ID[cell.id]}`} alt={symbol?.name ?? cell.id} draggable={false} />
                      {isWild && <span className="wild-mult-badge">{cell.wildMultiplier}×</span>}
                      {cell.instanceId !== undefined && activeWinBadges.filter((badge) => badge.cellId === cell.instanceId).map((badge) => (
                        <div className="win-hit-badge" key={badge.symbol}>
                          <strong>{money(badge.payout)}</strong>
                          <small>{badge.ways} WAYS</small>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="reel-glow" />
        </div>

        <aside className="side-controls">
          <div className="side-topbar">
            <button className="icon-button subtle info-button" onClick={() => setShowPaytable(true)} aria-label="Symbol values" title="Symbol values">
              <CircleHelp size={18} />
            </button>
            <button className="icon-button subtle" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
          <div className="result-strip side-result" aria-live="polite">
            {spinning ? (
              <><AudioLines size={16} className="pulse-icon" /> {cascadeCount > 0 ? `TUMBLE ${cascadeCount} · SPINNING...` : "SPINNING..."}</>
            ) : lastWin > 0 ? (
              <><Sparkles size={16} /> WIN <strong>{money(lastWin)}</strong></>
            ) : result ? (
              <>NO WIN — TRY AGAIN</>
            ) : (
              <>READY TO PLAY?</>
            )}
          </div>
          <div className="win-history" aria-live="polite">
            <div className="history-heading">SPIN WIN HISTORY</div>
            {winHistory.length > 0 ? (
              <div className="history-list">
                {winHistory.map((win, index) => {
                  const symbol = symbolById.get(win.symbol);
                  return (
                    <div className="history-row" key={`${index}-${win.symbol}`}>
                      <img src={`/assets/${ASSET_BY_ID[win.symbol]}`} alt="" />
                      <span className="history-symbol">
                        <strong>{symbol?.name ?? win.symbol}</strong>
                        <small>{win.reels} reels · {win.ways} ways</small>
                      </span>
                      <b>{money(win.payout)}</b>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="history-empty">{spinning ? "Waiting for wins..." : "Wins will appear here"}</div>
            )}
            {winHistory.length > 0 && (
              <div className="history-total">
                <span>TOTAL</span>
                <strong>{money(winHistory.reduce((sum, win) => sum + win.payout, 0))}</strong>
              </div>
            )}
          </div>
          <div className="balance-box side-balance">
            <span className="control-label"><Coins size={13} /> BALANCE</span>
            <strong>{money(balance)}</strong>
          </div>
          <button className="spin-button side-spin" onClick={runSpin} disabled={spinning || balance < bet}>
            <span className="spin-inner">
              <span className="spin-caption">{spinning ? "SPINNING" : "SPIN"}</span>
              <strong>{spinning ? "..." : "SPIN"}</strong>
            </span>
          </button>
          <div className="bet-control side-bet">
            <span className="control-label">BET</span>
            <div className="bet-stepper">
              <button onClick={() => adjustBet(-1)} disabled={spinning || bet <= GAME_SETTINGS.minBet}>−</button>
              <strong>{money(bet)}</strong>
              <button onClick={() => adjustBet(1)} disabled={spinning || bet >= GAME_SETTINGS.maxBet}>+</button>
            </div>
          </div>
          <button className="reset-balance" onClick={() => { setBalance(GAME_SETTINGS.startingBalance); setLastWin(0); setResult(null); }}>RESET BALANCE</button>
        </aside>
        </div>
      </section>

      {showPaytable && (
        <div className="modal-backdrop" onClick={() => setShowPaytable(false)}>
          <section className="paytable-modal rules-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowPaytable(false)}>×</button>
            <div className="rules-heading">
              <div className="eyebrow"><Sparkles size={13} /> MYSTIC CRYSTALS</div>
              <h2>GAME RULES & PAYOUTS</h2>
              <p>Symbols pay anywhere on the board. Payouts depend on the total number of matching symbols in a spin.</p>
            </div>
            <div className="paytable-scroll">
              <div className="payout-grid">
                {SYMBOLS.filter((symbol) => symbol.id !== "wild").map((symbol) => {
                  const values = PAYTABLE[symbol.id];
                  return (
                    <article className="payout-card" key={symbol.id}>
                      <img src={`/assets/${ASSET_BY_ID[symbol.id]}`} alt={symbol.name} />
                      <strong>{symbol.name}</strong>
                      <div className="payout-lines">
                        {[6, 5, 4, 3].map((count) => (
                          <span key={count}><b>{count}×</b><em>{values?.[count] !== undefined ? `${values[count].toFixed(2)}×` : "—"}</em></span>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <div className="rules-specials">
              <div><img src={`/assets/${ASSET_BY_ID.wild}`} alt="" /><span><strong>WILD</strong><small>Substitutes for regular symbols · random multiplier 2×–5×</small></span></div>
              <div><img src={`/assets/${SCATTER_ASSET}`} alt="" /><span><strong>SCATTER</strong><small>Bonus symbol · bonus feature coming soon</small></span></div>
            </div>
            <p className="modal-note">Payouts are bet multipliers. For example, 5× means five times your bet.</p>
          </section>
        </div>
      )}

      <footer className="page-footer">SLOT<span>.</span> <small>MADE FOR THE NEXT SPIN</small></footer>
    </main>
  );
}

export default App;
