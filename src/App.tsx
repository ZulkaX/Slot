import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { AudioLines, CircleHelp, Coins, Repeat, Sparkles, Volume2, VolumeX, Zap } from "lucide-react";
import { SYMBOLS, spinGame, type GameSymbol, type SpinResult, type SymbolId } from "./game";
import { ASSET_BY_ID, SCATTER_ASSET, BACKGROUND_ASSET, BONUS_BACKGROUND_ASSET, BONUS_MULTIPLIER_ASSETS } from "./visuals/assets";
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
  const [dropOffsets, setDropOffsets] = useState<Record<number, number>>({});
  const [muted, setMuted] = useState(true);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [showPaytable, setShowPaytable] = useState(false);
  const [bonusActive, setBonusActive] = useState(false);
  const [bonusExiting, setBonusExiting] = useState(false);
  const [bonusIntro, setBonusIntro] = useState(false);
  const [bonusPurchaseConfirm, setBonusPurchaseConfirm] = useState(false);
  const [bonusFinalWin, setBonusFinalWin] = useState(0);
  const [bonusDisplayedWin, setBonusDisplayedWin] = useState(0);
  const [bonusBusy, setBonusBusy] = useState(false);
  const [bonusBoard, setBonusBoard] = useState<Array<number | null>>(Array(36).fill(null));
  const [bonusRows, setBonusRows] = useState(4);
  const [bonusUnlockingRow, setBonusUnlockingRow] = useState<number | null>(null);
  const [bonusLives, setBonusLives] = useState(3);
  const [bonusWave, setBonusWave] = useState(0);
  const [bonusTotal, setBonusTotal] = useState(0);
  const [bonusBet, setBonusBet] = useState(0);
  const [bonusPayoutLimit, setBonusPayoutLimit] = useState(0);
  const [bonusEnding, setBonusEnding] = useState(false);
  const [bonusMaxWin, setBonusMaxWin] = useState(false);
  const [bonusRollingCells, setBonusRollingCells] = useState<Record<number, number>>({});

  const symbolById = useMemo(
    () => new Map(SYMBOLS.map((symbol) => [symbol.id, symbol])),
    [],
  );

  useEffect(() => {
    if (!bonusEnding) return;
    const duration = bonusMaxWin ? 3200 : 2400;
    const start = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setBonusDisplayedWin(Number((bonusFinalWin * eased).toFixed(2)));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [bonusEnding, bonusFinalWin, bonusMaxWin]);

  const startBonus = (triggerBet: number, previousSpinWin = 0) => {
    setBonusPayoutLimit(Math.max(0, triggerBet * 5000 - previousSpinWin));
    setBonusBoard(Array(36).fill(null));
    setBonusRows(4);
    setBonusUnlockingRow(null);
    setBonusLives(3);
    setBonusWave(0);
    setBonusTotal(0);
    setBonusFinalWin(0);
    setBonusDisplayedWin(0);
    setBonusBet(triggerBet);
    setBonusEnding(false);
    setBonusMaxWin(false);
    setBonusBusy(false);
    setBonusIntro(true);
    setBonusExiting(false);
    setBonusActive(true);
  };

  const beginBonus = () => setBonusIntro(false);

  const pickBonusMultiplier = () => {
    const values = [1, 2, 3, 5, 10, 25, 50, 100, 150, 250];
    const weights = [35, 25, 15, 10, 7, 4, 2, 1.5, 0.4, 0.1];
    let roll = Math.random() * 100;
    for (let index = 0; index < values.length; index += 1) {
      roll -= weights[index];
      if (roll <= 0) return values[index];
    }
    return 1;
  };

  const buyBonus = () => {
    const purchaseCost = Number((bet * 100).toFixed(2));
    if (spinning || bonusActive || balance < purchaseCost) return;
    setBonusPurchaseConfirm(true);
  };

  const confirmBuyBonus = () => {
    const purchaseCost = Number((bet * 100).toFixed(2));
    if (spinning || bonusActive || balance < purchaseCost) { setBonusPurchaseConfirm(false); return; }
    setBonusPurchaseConfirm(false);
    setBalance((value) => Number((value - purchaseCost).toFixed(2)));
    setLastWin(0); setResult(null); setWinHistory([]);
    startBonus(bet);
  };

  const runBonusWave = async () => {
    if (bonusBusy || !bonusActive || bonusEnding) return;
    setBonusBusy(true);
    const nextBoard = [...bonusBoard];
    // The board always stays 6 columns wide. It starts with 4 active rows;
    // a completely filled row unlocks the next one, up to all 6 rows.
    const emptyCells = Array.from({ length: bonusRows }, (_, row) =>
      Array.from({ length: 6 }, (_, column) => row * 6 + column),
    ).flat().filter((index) => nextBoard[index] === null);
    let hits = 0;

    // Hold-and-respin: every empty position spins together; landed multipliers lock.
    const rolling: Record<number, number> = {};
    emptyCells.forEach((index) => {
      rolling[index] = pickBonusMultiplier();
      if (Math.random() < 0.0395) {
        nextBoard[index] = pickBonusMultiplier();
        hits += 1;
      }
    });

    setBonusWave((value) => value + 1);
    setBonusRollingCells(rolling);
    for (let tick = 0; tick < 14; tick += 1) {
      await wait(turboMode ? 58 : 165);
      const nextRolling: Record<number, number> = {};
      emptyCells.forEach((index) => {
        if (nextBoard[index] === null || rolling[index] !== undefined) {
          nextRolling[index] = pickBonusMultiplier();
        }
      });
      setBonusRollingCells(nextRolling);
    }
    // Stop the shared respin in a sweeping wave: left-to-right columns,
    // top-to-bottom within each column. Each landed multiplier locks with a beat.
    const stopOrder = [...emptyCells].sort((a, b) =>
      (a % 6) - (b % 6) || Math.floor(a / 6) - Math.floor(b / 6),
    );
    const rollingAtStop = { ...rolling };
    const revealedBoard = [...bonusBoard];
    for (const index of stopOrder) {
      delete rollingAtStop[index];
      setBonusRollingCells({ ...rollingAtStop });
      if (nextBoard[index] !== null) {
        revealedBoard[index] = nextBoard[index];
        setBonusBoard([...revealedBoard]);
        await wait(turboMode ? 100 : 285);
      } else {
        await wait(turboMode ? 38 : 105);
      }
    }
    setBonusRollingCells({});
    if (hits > 0) await wait(turboMode ? 245 : 700);

    // Every six landed multipliers unlock one additional row:
    // 6 collected symbols unlock row 5; 12 unlock row 6.
    const landedCount = nextBoard.filter((value) => value !== null).length;
    const nextRows = Math.min(6, 4 + Math.floor(landedCount / 6));
    if (nextRows > bonusRows) {
      setBonusUnlockingRow(bonusRows);
      setBonusRows(nextRows);
      await wait(turboMode ? 368 : 1050);
      setBonusUnlockingRow(null);
    }

    const nextTotal = nextBoard.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    const nextLives = hits > 0 ? 3 : bonusLives - 1;
    const fullBoard = nextRows === 6 && nextBoard.every((value) => value !== null);
    const ended = fullBoard || nextLives <= 0;

    setBonusTotal(nextTotal);
    setBonusLives(nextLives);
    if (ended) {
      const payoutMultiplier = fullBoard ? 5000 : Math.min(5000, nextTotal);
      const finalWin = Number(Math.min(bonusPayoutLimit, bonusBet * payoutMultiplier).toFixed(2));
      setBonusMaxWin(fullBoard && finalWin >= bonusBet * 5000);
      setBonusDisplayedWin(0);
      setBonusFinalWin(finalWin);
      setBalance((value) => Number((value + finalWin).toFixed(2)));
      setLastWin(finalWin);
      setBonusEnding(true);
      await wait(fullBoard ? 3400 : 2800);
    }
    setBonusRollingCells({});
    setBonusBusy(false);
  };

  const runSpin = async () => {
    if (spinning || balance < bet) return;
    setSpinning(true);
    setBalance((value) => Number((value - bet).toFixed(2)));
    setLastWin(0);
    setWinHistory([]);
    setCascadeCount(0);
    setTumblePhase("idle");
    setResult(null);

    const next = spinGame(bet);
    const openingGrid = next.cascades[0]?.grid ?? next.grid;
    const scatterCount = openingGrid.flat().filter((cell) => cell.id === "scatter").length;
    setGrid(openingGrid);
    setTumblePhase("spin-drop");
    await wait(turboMode ? 665 : 1900);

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
      setWinHistory((history) => [...history, ...cascade.wins.map((win) => ({ symbol: win.symbol, payout: win.payout, reels: win.reels, ways: win.ways }))]);
      setCascadeCount(index + 1);
      setTumblePhase("win");
      await wait(turboMode ? 368 : 1050);

      setTumblePhase("clear");
      setLastWin((value) => Number((value + cascade.totalWin).toFixed(2)));
      setBalance((value) => Number((value + cascade.totalWin).toFixed(2)));
      await wait(turboMode ? 182 : 520);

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
      await wait(turboMode ? 438 : 1250);
      setTumblePhase("idle");
      setDropOffsets({});
    }
    setTumblePhase("idle");
    setWinningCellIds(new Set());
    setDropOffsets({});
    setGrid(next.grid);
    setResult(next);
    setSpinning(false);
    if (scatterCount >= 3) {
      setAutoSpin(false);
      startBonus(bet, next.totalWin);
    }
  };

  useEffect(() => {
    if (!autoSpin || spinning || bonusActive) return;
    if (balance < bet) {
      setAutoSpin(false);
      return;
    }
    const timer = window.setTimeout(() => { void runSpin(); }, turboMode ? 180 : 500);
    return () => window.clearTimeout(timer);
  }, [autoSpin, spinning, bonusActive, balance, bet, turboMode]);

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
        <div className={`reels-wrap ${turboMode ? "turbo-mode" : ""} ${spinning && tumblePhase === "idle" ? "is-spinning" : ""} ${tumblePhase === "spin-drop" ? "is-spin-dropping" : ""} ${tumblePhase === "win" ? "is-winning" : ""} ${tumblePhase === "clear" ? "is-clearing" : ""} ${tumblePhase === "drop" ? "is-tumbling" : ""}`}>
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
              <strong>{spinning ? "..." : ""}</strong>
            </span>
          </button>
          <div className="side-spin-modes">
            <button className={`mode-button turbo-toggle ${turboMode ? "is-active" : ""}`} onClick={() => setTurboMode((value) => !value)} aria-pressed={turboMode} title="Speed up all game animations">
              <Zap size={14} /> TURBO
            </button>
            <button className={`mode-button auto-toggle ${autoSpin ? "is-active" : ""}`} onClick={() => setAutoSpin((value) => !value)} disabled={bonusActive || balance < bet && !spinning} aria-pressed={autoSpin} title={autoSpin ? "Stop automatic spins" : "Start automatic spins"}>
              <Repeat size={13} /> {autoSpin ? "STOP" : "AUTO"}
            </button>
          </div>
          <button
            className="bonus-buy-button"
            onClick={buyBonus}
            disabled={spinning || bonusActive || balance < bet * 100}
            title={`Buy the bonus for ${money(bet * 100)}`}
          >
            <span>BUY BONUS</span>
            <small>{money(bet * 100)}</small>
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


      {bonusPurchaseConfirm && (
        <div className="modal-backdrop bonus-purchase-backdrop" onClick={() => setBonusPurchaseConfirm(false)}>
          <section className="bonus-purchase-modal" role="dialog" aria-modal="true" aria-label="Confirm bonus purchase" onClick={(event) => event.stopPropagation()}>
            <div className="bonus-intro-kicker"><Sparkles size={16} /> CRYSTAL KINGDOM</div>
            <h2>BUY BONUS?</h2>
            <p>You are about to purchase the Crystal Multiplier Bonus.</p>
            <div className="bonus-purchase-price"><span>PURCHASE COST</span><strong>{money(bet * 100)}</strong></div>
            <div className="bonus-purchase-actions">
              <button className="bonus-cancel-button" onClick={() => setBonusPurchaseConfirm(false)}>CANCEL</button>
              <button className="bonus-confirm-button" onClick={confirmBuyBonus}>CONFIRM PURCHASE</button>
            </div>
          </section>
        </div>
      )}
      {bonusActive && (
        <section className={`bonus-overlay ${bonusExiting ? "is-exiting" : ""}`} style={{ backgroundImage: `linear-gradient(180deg, rgba(9,8,18,.28), rgba(9,8,18,.62)), url("/assets/${BONUS_BACKGROUND_ASSET}")` }}>
          <div className="bonus-shell">
            <section className="game-heading bonus-heading" aria-label="Bonus title">
              <div className="game-heading-kicker"><Sparkles size={14} /> CRYSTAL KINGDOM</div>
              <h1>CRYSTAL <span>MULTIPLIER BONUS</span></h1>
            </section>
            {bonusIntro ? (
              <section className="game-card bonus-game-card bonus-intro-card">
                <div className="bonus-intro-content">
                  <div className="bonus-intro-kicker"><Sparkles size={16} /> BONUS FEATURE UNLOCKED</div>
                  <h2>CRYSTAL <span>MULTIPLIER BONUS</span></h2>
                  <p className="bonus-intro-lead">HOLD YOUR CRYSTALS. BUILD YOUR MULTIPLIER.</p>
                  <div className="bonus-intro-rules">
                    <p><strong>3 RESPINS</strong> Start with three respins. Any new multiplier restores all three.</p>
                    <p><strong>HOLD & COLLECT</strong> Landed multipliers stay on the board and add together.</p>
                    <p><strong>EXPAND THE BOARD</strong> Collect 6 multipliers to unlock row 5, then 12 to unlock row 6.</p>
                    <p><strong>END & MAX WIN</strong> Three empty respins end the bonus. Maximum payout: 5000× your bet.</p>
                  </div>
                  <button className="bonus-start-button" onClick={beginBonus}>
                    <span>BONUS IS READY</span>
                    <strong>CLICK TO START</strong>
                  </button>
                  <p className="bonus-intro-footnote">GOOD LUCK — MAY THE CRYSTALS SHINE</p>
                </div>
              </section>
            ) : (
            <section className="game-card bonus-game-card">
              <div className="bonus-max-prompt"><span>CRYSTAL CHALLENGE</span><strong>FILL THE ENTIRE BOARD</strong><em>FILL ALL 36 SLOTS TO WIN 5000×</em></div>
              <div className={`board-layout bonus-board-layout ${turboMode ? "turbo-mode" : ""}`}>
                <div className="bonus-board" aria-label={`${bonusRows} active rows out of 6, 6 columns`}>
                  {Array.from({ length: 36 }, (_, index) => {
                    const row = Math.floor(index / 6);
                    const value = bonusBoard[index];
                    const locked = row >= bonusRows;
                    const unlocking = row === bonusUnlockingRow;
                    return (
                      <div
                        className={`bonus-tile ${value !== null ? "is-filled" : ""} ${bonusRollingCells[index] !== undefined ? "is-rolling" : ""} ${locked ? "is-locked" : ""} ${unlocking ? "is-unlocking" : ""} ${row === bonusRows ? "is-next-row" : ""}`}
                        key={index}
                        style={{ "--bonus-delay": "0ms" } as CSSProperties}
                      >
                        {locked || unlocking ? (
                          <div className="bonus-lock-content" aria-label={unlocking ? "Row unlocking" : "Locked row"}>
                            <span className="bonus-lock-icon" aria-hidden="true">🔒</span>
                            {!unlocking && index % 6 === 0 && (
                              <span className="bonus-lock-progress">
                                {Math.max(0, (row === 4 ? 6 : 12) - bonusBoard.filter((item) => item !== null).length)} MORE TO UNLOCK
                              </span>
                            )}
                          </div>
                        ) : (
                          <>
                            {value !== null && <img src={`/assets/${BONUS_MULTIPLIER_ASSETS[value]}`} alt={`${value}x multiplier`} />}
                            {value === null && bonusRollingCells[index] !== undefined && (
                              <img className="bonus-roll-art" src={`/assets/${BONUS_MULTIPLIER_ASSETS[bonusRollingCells[index]]}`} alt="" aria-hidden="true" />
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                <aside className="side-controls bonus-side-controls">
                  <div className="side-topbar bonus-topbar">
                    <span className="bonus-panel-label">CRYSTAL BONUS</span>
                    <span className="bonus-wave">ROUND {bonusWave}</span>
                  </div>
                  <div className="result-strip side-result bonus-lives">
                    <span>RESPINS LEFT</span><strong>{"♥ ".repeat(bonusLives).trim() || "—"}</strong>
                  </div>
                  <div className="bonus-stats bonus-current-hit">
                    <div className="bonus-collected-total"><small>COLLECTED MULTIPLIER</small><strong>{bonusTotal}×</strong></div>
                  </div>
                  <div className="balance-box side-balance">
                    <span className="control-label"><Coins size={13} /> BALANCE</span>
                    <strong>{money(balance)}</strong>
                  </div>
                  {bonusEnding ? (
                    <div className="bonus-ending">{bonusMaxWin ? "FULL BOARD — MAX WIN 5000×!" : "BONUS COMPLETE"}</div>
                  ) : (
                    <button className="spin-button side-spin bonus-reveal-button" onClick={runBonusWave} disabled={bonusBusy}>
                      <span className="spin-inner">
                        <span className="spin-caption">{bonusBusy ? "RESPINNING" : "RESPIN"}</span>
                        <strong>{bonusBusy ? "..." : ""}</strong>
                      </span>
                    </button>
                  )}
                  <button
                    className={`mode-button bonus-turbo-toggle ${turboMode ? "is-active" : ""}`}
                    onClick={() => setTurboMode((value) => !value)}
                    aria-pressed={turboMode}
                    title="Speed up bonus animations"
                  >
                    <Zap size={14} /> TURBO {turboMode ? "ON" : "OFF"}
                  </button>
                </aside>
              </div>
            </section>
            )}
            {bonusEnding && (
              <div className={`bonus-result-backdrop ${bonusMaxWin ? "is-max-win" : ""}`}>
                <div className="bonus-result-panel">
                  <div className="bonus-intro-kicker"><Sparkles size={16} /> CRYSTAL KINGDOM</div>
                  <h2>{bonusMaxWin ? "CRYSTAL KINGDOM JACKPOT!" : "BONUS COMPLETE"}</h2>
                  <p>{bonusMaxWin ? "MAXIMUM WIN UNLOCKED" : "YOUR TOTAL WIN"}</p>
                  <strong className="bonus-final-amount">{money(bonusDisplayedWin)}</strong>
                  <span className="bonus-final-multiplier">{bonusMaxWin ? "5000× MAX WIN" : String(Number((bonusFinalWin / Math.max(bonusBet, 0.01)).toFixed(2))) + "× BONUS PAYOUT"}</span>
                  <button className="bonus-start-button" onClick={() => {
                    setBonusExiting(true);
                    window.setTimeout(() => {
                      setBonusActive(false);
                      setBonusEnding(false);
                      setBonusBusy(false);
                      setBonusExiting(false);
                    }, 1250);
                  }}>
                    <span>RETURN TO GAME</span><strong>CONTINUE</strong>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {showPaytable && (
        <div className="modal-backdrop" onClick={() => setShowPaytable(false)}>
          <section className="paytable-modal rules-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowPaytable(false)}>×</button>
            <div className="rules-heading">
              <div className="eyebrow"><Sparkles size={13} /> MYSTIC CRYSTALS</div>
              <h2>GAME RULES & PAYOUTS</h2>
              <p>Match symbols from left to right across 4, 5 or 6 reels. WILDs substitute for regular symbols.</p>
              <div className="payout-bet-note">PAYOUTS AT CURRENT BET <strong>{money(bet)}</strong></div>
            </div>
            <div className="paytable-scroll">
              <div className="payout-grid">
                {SYMBOLS.filter((symbol) => symbol.id !== "wild" && symbol.id !== "scatter").map((symbol) => {
                  const values = PAYTABLE[symbol.id];
                  return (
                    <article className="payout-card" key={symbol.id}>
                      <div className="payout-symbol">
                        <img src={`/assets/${ASSET_BY_ID[symbol.id]}`} alt={symbol.name} />
                        <strong>{symbol.name}</strong>
                      </div>
                      <div className="payout-lines">
                        {[4, 5, 6].map((count) => (
                          <span key={count}><b>{count} REELS</b><em>{values?.[count] !== undefined ? money(bet * values[count]) : "—"}</em></span>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <div className="rules-specials">
              <div><img src={`/assets/${ASSET_BY_ID.wild}`} alt="" /><span><strong>WILD</strong><small>Substitutes for regular symbols and can help form winning ways.</small></span></div>
              <div><img src={`/assets/${SCATTER_ASSET}`} alt="" /><span><strong>SCATTER</strong><small>Triggers Crystal Multiplier Bonus with 3+ scatters</small></span></div>
            </div>
            <p className="modal-note">Payouts are shown in euros for your current bet. Multiple matching ways can increase the total win.</p>
          </section>
        </div>
      )}

      <footer className="page-footer">SLOT<span>.</span> <small>MADE FOR THE NEXT SPIN</small></footer>
    </main>
  );
}

export default App;
