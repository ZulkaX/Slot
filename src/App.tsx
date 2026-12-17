import { useMemo, useState } from "react";
import { AudioLines, CircleHelp, Coins, Sparkles, Volume2, VolumeX } from "lucide-react";
import { SYMBOLS, spinGame, type GameSymbol, type SpinResult, type SymbolId } from "./game";

const ASSET_BY_ID: Record<SymbolId, string> = {
  crown: "01_amethyst_high.webp",
  diamond: "02_sapphire_high.webp",
  ruby: "03_ruby_high.webp",
  sapphire: "04_emerald_high.webp",
  amethyst: "05_citrine_high.webp",
  ace: "06_blue_gem_low.webp",
  king: "07_red_gem_low.webp",
  queen: "08_green_gem_low.webp",
  jack: "09_citrine_low.webp",
  ten: "10_clear_quartz_low.webp",
  nine: "11_amethyst_geode_low.webp",
  wild: "Glowing Wild Purple Crystal Emblem.webp",
};
const SCATTER_ASSET = "Glowing Crystal Scatter Emblem.webp";
const BACKGROUND_ASSET = "Mystic Crystal Cave Backdrop.webp";

const money = (value: number) =>
  new Intl.NumberFormat("et-EE", { style: "currency", currency: "EUR" }).format(value);

const initialGrid: GameSymbol[][] = Array.from({ length: 6 }, (_, col) =>
  Array.from({ length: 6 }, (_, row) => ({
    id: (["ace", "king", "queen", "jack", "ten", "nine"] as SymbolId[])[(col + row) % 6],
  })),
);

function App() {
  const [balance, setBalance] = useState(100);
  const [bet, setBet] = useState(0.2);
  const [grid, setGrid] = useState(initialGrid);
  const [lastWin, setLastWin] = useState(0);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [muted, setMuted] = useState(true);
  const [showPaytable, setShowPaytable] = useState(false);

  const symbolById = useMemo(
    () => new Map(SYMBOLS.map((symbol) => [symbol.id, symbol])),
    [],
  );

  const runSpin = () => {
    if (spinning || balance < bet) return;
    setSpinning(true);
    setBalance((value) => Number((value - bet).toFixed(2)));
    setLastWin(0);
    setResult(null);

    window.setTimeout(() => {
      const next = spinGame(bet);
      setGrid(next.grid);
      setResult(next);
      setLastWin(next.totalWin);
      setBalance((value) => Number((value + next.totalWin).toFixed(2)));
      setSpinning(false);
    }, 650);
  };

  const adjustBet = (direction: -1 | 1) => {
    const next = Math.min(5, Math.max(0.2, Number((bet + direction * 0.2).toFixed(2))));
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

        <div className={`reels-wrap ${spinning ? "is-spinning" : ""}`}>
          <div className="reels-grid">
            {grid.map((column, colIndex) => (
              <div className="reel-column" key={colIndex}>
                {column.map((cell, rowIndex) => {
                  const symbol = symbolById.get(cell.id);
                  const isWild = cell.id === "wild";
                  return (
                    <div className={`symbol-cell ${symbol?.tier ?? "low"} ${isWild ? "wild-cell" : ""} ${result?.wins.some((win) => win.symbol === cell.id) ? "win-cell" : ""}`} key={rowIndex}>
                      <img className="symbol-art" src={`/assets/${ASSET_BY_ID[cell.id]}`} alt={symbol?.name ?? cell.id} draggable={false} />
                      {isWild && <span className="wild-tag">WILD</span>}
                      {isWild && <span className="wild-mult">{cell.wildMultiplier}×</span>}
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
            <><AudioLines size={16} className="pulse-icon" /> ÕNN PÖÖRLEB...</>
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
              <button onClick={() => adjustBet(-1)} disabled={spinning || bet <= 0.2}>−</button>
              <strong>{money(bet)}</strong>
              <button onClick={() => adjustBet(1)} disabled={spinning || bet >= 5}>+</button>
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
          <button onClick={() => { setBalance(100); setLastWin(0); setResult(null); }}>LÄHTESTA SALDO</button>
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
