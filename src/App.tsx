import { useMemo, useState, type CSSProperties } from "react";
import { AudioLines, CircleHelp, Coins, Sparkles, Volume2, VolumeX } from "lucide-react";
import { SYMBOLS, spinGame, type GameSymbol, type SpinResult, type SymbolId } from "./game";
import { ASSET_BY_ID, SCATTER_ASSET, BACKGROUND_ASSET } from "./visuals/assets";
import { GAME_SETTINGS } from "./config/gameConfig";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const money = (value: number) =>
  new Intl.NumberFormat("et-EE", { style: "currency", currency: "EUR" }).format(value);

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
  const [result, setResult] = useState<SpinResult | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [cascadeCount, setCascadeCount] = useState(0);
  const [tumblePhase, setTumblePhase] = useState<"idle" | "spin-drop" | "win" | "clear" | "drop">("idle");
  const [winningCellIds, setWinningCellIds] = useState<Set<number>>(new Set());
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
    setCascadeCount(0);
    setTumblePhase("idle");
    setResult(null);

    const next = spinGame(bet);
    const openingGrid = next.cascades[0]?.grid ?? next.grid;
    setGrid(openingGrid);
    setTumblePhase("spin-drop");
    await wait(1300);

    for (let index = 0; index < next.cascades.length; index += 1) {
      const cascade = next.cascades[index];
      const nextGrid = next.cascades[index + 1]?.grid ?? next.grid;
      const winningIds = new Set<number>();
      cascade.grid.forEach((column, colIndex) => column.forEach((cell) => {
        if (cell.instanceId !== undefined && cascade.wins.some((win) =>
          colIndex < win.reels && (cell.id === win.symbol || cell.id === "wild"),
        )) winningIds.add(cell.instanceId);
      }));

      setDropOffsets({});
      setWinningCellIds(winningIds);
      setGrid(cascade.grid);
      setResult({ ...cascade, cascades: next.cascades });
      setCascadeCount(index + 1);
      setTumblePhase("win");
      await wait(1050);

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
    <main className="app-shell" style={{ backgroundImage: `linear-gradient(180deg, rgba(9,8,18,.48), rgba(9,8,18,.88)), url("/assets/${BACKGROUND_ASSET}")` }}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#" aria-label="SLOT avaleht">
          <span className="brand-mark">S</span>
          <span>SLOT<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> DEMO MODE <span className="topbar-divider">/</span> 6×6 WAYS</div>
        <button className="icon-button" onClick={() => setShowPaytable((value) => !value)} aria-label="Mänguinfo">
          <CircleHelp size={18} />
        </button>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={13} /> THE WAYS OF FORTUNE</div>
        <h1>Find your <span>fortune.</span></h1>
        <p>Kuus rulli. Kuus rida. Piiramatud võimalused.</p>
      </section>

      <section className="game-card">
        <div className="game-meta">
          <div><span className="meta-label">MÄNGULAUD</span><strong>6 × 6</strong></div>
          <div className="ways-indicator"><span className="ways-number">46 656</span><span className="meta-label">VÕIMALIKKU TEED</span></div>
          <div className="vol-control">
            <button className="icon-button subtle" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Lülita heli sisse" : "Lülita heli välja"}>
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
        </div>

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
                        ? ({ "--spin-delay": `${rowIndex * 170 + colIndex * 55}ms` } as CSSProperties)
                        : cell.instanceId !== undefined && dropOffsets[cell.instanceId] !== undefined
                          ? ({ "--drop-rows": dropOffsets[cell.instanceId] } as CSSProperties)
                          : undefined}
                    >
                      <img className="symbol-art" src={`/assets/${ASSET_BY_ID[cell.id]}`} alt={symbol?.name ?? cell.id} draggable={false} />
                      {isWild && <span className="wild-tag">WILD</span>}
                      {isWild && <span className="wild-mult-badge">{cell.wildMultiplier}×</span>}
                      {!isWild && <span className="symbol-name">{symbol?.name}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="reel-glow" />
        </div>

        <div className="result-strip" aria-live="polite">
          {spinning ? (
            <><AudioLines size={16} className="pulse-icon" /> {cascadeCount > 0 ? `KUKKUMINE ${cascadeCount} · ÕNN PÖÖRLEB...` : "ÕNN PÖÖRLEB..."}</>
          ) : lastWin > 0 ? (
            <><Sparkles size={16} /> VÕIT <strong>{money(lastWin)}</strong></>
          ) : result ? (
            <>SEEKORD MITTE — PROOVI UUESTI</>
          ) : (
            <>VALMIS MÄNGIMA?</>
          )}
        </div>

        <div className="control-panel">
          <div className="balance-box">
            <span className="control-label"><Coins size={13} /> SALDO</span>
            <strong>{money(balance)}</strong>
          </div>
          <div className="bet-control">
            <span className="control-label">PANUS</span>
            <div className="bet-stepper">
              <button onClick={() => adjustBet(-1)} disabled={spinning || bet <= GAME_SETTINGS.minBet}>−</button>
              <strong>{money(bet)}</strong>
              <button onClick={() => adjustBet(1)} disabled={spinning || bet >= GAME_SETTINGS.maxBet}>+</button>
            </div>
            <span className="bet-range">0,20 € — 5,00 €</span>
          </div>
          <button className="spin-button" onClick={runSpin} disabled={spinning || balance < bet}>
            <span className="spin-inner">
              <span className="spin-caption">{spinning ? "ÕNN PÖÖRLEB" : "VAJUTA"}</span>
              <strong>{spinning ? "..." : "SPIN"}</strong>
            </span>
          </button>
        </div>
        <div className="game-footer">
          <span>DEMO SALDO · PÄRISRAHA EI KASUTATA</span>
          <button onClick={() => { setBalance(GAME_SETTINGS.startingBalance); setLastWin(0); setResult(null); }}>LÄHTESTA SALDO</button>
        </div>
      </section>

      <section className="symbol-legend">
        <div className="legend-heading"><span>MAKSESÜMBOLID</span><span>11 SÜMBOLIT + WILD</span></div>
        <div className="legend-list">
          {SYMBOLS.map((symbol) => (
            <div className={`legend-item ${symbol.tier}`} key={symbol.id}>
              <img className="legend-art" src={`/assets/${ASSET_BY_ID[symbol.id]}`} alt="" loading="lazy" />
              <span>{symbol.name}</span>
              {symbol.tier === "wild" && <small>2×–5×</small>}
            </div>
          ))}
          <div className="legend-item scatter-legend">
            <img className="legend-art" src={`/assets/${SCATTER_ASSET}`} alt="" loading="lazy" />
            <span>SCATTER</span>
          </div>
        </div>
      </section>

      {showPaytable && (
        <div className="modal-backdrop" onClick={() => setShowPaytable(false)}>
          <section className="paytable-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowPaytable(false)}>×</button>
            <div className="eyebrow"><Sparkles size={13} /> MÄNGUINFO</div>
            <h2>Võidumehaanika</h2>
            <p>Võidud tekivad, kui sama sümbol või seda asendav Wild ilmub vähemalt kolmel järjestikusel rullil, alustades vasakult esimesest rullist. Iga sobiv positsioon loob täiendava võidutee.</p>
            <p>Wild asendab kõiki tavalisi sümboleid ja kannab juhuslikku kordajat 2×, 3×, 4× või 5×. Wildide kordajad korrutatakse iga vastava võidutee puhul kokku. SCATTER on eraldi boonusmärk.</p>
            <p className="modal-note">Tegemist on mängitava demoga. Väljamaksetabel ja sümbolite kaalud on prototüübi algseaded ning neid saab hiljem muuta.</p>
          </section>
        </div>
      )}

      <footer className="page-footer">SLOT<span>.</span> <small>DESIGNED FOR THE NEXT SPIN</small></footer>
    </main>
  );
}

export default App;
