import { useEffect, useMemo, useRef, useState } from "react";
import Board from "./Board";

type SquareValue = "X" | "O" | null;

function calculateWinner(squares: SquareValue[]) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a, b, c] };
    }
  }
  return null;
}

// Basic WebAudio helper for small effects
function makePlayer() {
  const ctx =
    typeof window !== "undefined"
      ? new (window.AudioContext || (window as any).webkitAudioContext)()
      : null;
  function play(freq: number, type = "sine", duration = 0.09, gain = 0.12) {
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type as OscillatorType;
      o.frequency.value = freq;
      g.gain.value = gain;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      o.stop(ctx.currentTime + duration + 0.02);
    } catch (e) {
      // ignore
    }
  }
  return { play };
}

export default function Game() {
  const [squares, setSquares] = useState<SquareValue[]>(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);
  const [history, setHistory] = useState<SquareValue[][]>([]);
  const result = useMemo(() => calculateWinner(squares), [squares]);
  const isDraw = !result && squares.every(Boolean);

  // game options
  const [mode, setMode] = useState<"pvp" | "cpu">(
    () => (localStorage.getItem("mode") as any) || "pvp"
  );
  const [aiPlayer, setAiPlayer] = useState<"X" | "O">(
    () => (localStorage.getItem("aiPlayer") as "X" | "O") || "O"
  );
  const [difficulty, setDifficulty] = useState<"easy" | "hard">(
    () => (localStorage.getItem("difficulty") as any) || "hard"
  );
  const [soundOn, setSoundOn] = useState(
    () => localStorage.getItem("sound") !== "off"
  );

  const audio = useRef(makePlayer());

  useEffect(() => {
    if (history.length > 100) setHistory(h => h.slice(-50));
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem("mode", mode);
      localStorage.setItem("aiPlayer", aiPlayer);
      localStorage.setItem("difficulty", difficulty);
      localStorage.setItem("sound", soundOn ? "on" : "off");
    } catch {}
  }, [mode, aiPlayer, difficulty, soundOn]);

  // helper: get available moves
  function availableMoves(board: SquareValue[]) {
    return board.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
  }

  // minimax for hard difficulty
  function bestMoveMinimax(board: SquareValue[], ai: SquareValue) {
    const opponent: SquareValue = ai === "X" ? "O" : "X";

    function minimax(
      cur: SquareValue[],
      player: SquareValue,
      depth = 0
    ): { score: number; move: number | null } {
      const r = calculateWinner(cur);
      if (r) {
        if (r.winner === ai) return { score: 10 - depth, move: null };
        if (r.winner === opponent) return { score: depth - 10, move: null };
      }
      if (cur.every(Boolean)) return { score: 0, move: null };

      const moves = availableMoves(cur);
      let best = {
        score: player === ai ? -Infinity : Infinity,
        move: null as number | null,
      };

      for (const m of moves) {
        cur[m] = player;
        const res = minimax(cur, player === "X" ? "O" : "X", depth + 1);
        cur[m] = null;
        if (player === ai) {
          if (res.score > best.score) best = { score: res.score, move: m };
        } else {
          if (res.score < best.score) best = { score: res.score, move: m };
        }
      }
      return best;
    }

    const copy = board.slice();
    const pick = minimax(copy, ai, 0).move;
    return pick ?? null;
  }

  function randomMove(board: SquareValue[]) {
    const moves = availableMoves(board);
    if (moves.length === 0) return null;
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // play a move (human or AI uses this)
  function makeMove(i: number | null) {
    if (i === null) return;
    if (squares[i] || result) return;
    setHistory(h => [...h, squares.slice()]);
    const next = squares.slice();
    next[i] = xIsNext ? "X" : "O";
    setSquares(next);
    setXIsNext(v => !v);
    if (soundOn) audio.current.play(440, "sine", 0.08, 0.09);
  }

  function handleClick(i: number) {
    // if it's CPU turn, ignore clicks
    if (mode === "cpu") {
      const isAiTurn =
        (xIsNext && aiPlayer === "X") || (!xIsNext && aiPlayer === "O");
      if (isAiTurn) return;
    }
    if (squares[i] || result) return;
    makeMove(i);
  }

  function jumpTo(step: number) {
    setSquares(history[step].slice());
    setHistory(h => h.slice(0, step));
    setXIsNext(history[step].filter(Boolean).length % 2 === 0 ? true : false);
  }

  function restart() {
    setSquares(Array(9).fill(null));
    setXIsNext(true);
    setHistory([]);
  }

  // update: when result changes, play sounds
  useEffect(() => {
    if (!soundOn) return;
    if (result) {
      // winner
      audio.current.play(880, "sine", 0.18, 0.14);
      // tiny celebratory tone
      setTimeout(() => audio.current.play(660, "sine", 0.12, 0.1), 140);
    } else if (isDraw) {
      audio.current.play(240, "sine", 0.18, 0.14);
    }
  }, [result, isDraw, soundOn]);

  // AI move effect: if mode=cpu and it's AI's turn, schedule AI move
  useEffect(() => {
    if (mode !== "cpu") return;
    if (result || isDraw) return;
    const isAiTurn =
      (xIsNext && aiPlayer === "X") || (!xIsNext && aiPlayer === "O");
    if (!isAiTurn) return;

    let mounted = true;
    const timeout = setTimeout(() => {
      if (!mounted) return;
      const move =
        difficulty === "easy"
          ? randomMove(squares)
          : bestMoveMinimax(squares, aiPlayer);
      // small fallback to random
      const pick = move ?? randomMove(squares);
      if (pick !== null && pick !== undefined) makeMove(pick);
    }, 420 + Math.random() * 600);

    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, xIsNext, aiPlayer, difficulty, squares, result, isDraw]);

  // theme toggle
  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {}
  }

  // small UI handlers
  function setModeAndReset(m: "pvp" | "cpu") {
    setMode(m);
    restart();
  }

  function setAiAndReset(side: "X" | "O") {
    setAiPlayer(side);
    restart();
  }

  return (
    <div className="game">
      <section className="panel">
        <div className="controls flex items-start justify-between">
          <div className="max-[800px]:mx-auto">
            <div className="status">
              {result ? (
                <span>
                  Winner:{" "}
                  <span className={result.winner?.toLowerCase()}>
                    {result.winner}
                  </span>
                </span>
              ) : isDraw ? (
                "Draw"
              ) : (
                <span>
                  Next:{" "}
                  <span className={xIsNext ? "x" : "o"}>
                    {xIsNext ? "X" : "O"}
                  </span>
                </span>
              )}
            </div>
            <div className="sub">
              Click any cell to place your mark. First to get 3 in a row wins.
            </div>
          </div>

          <div className="flex flex-row items-center max-[800px]:flex-col gap-2 my-2 mx-auto">
            <div className="flex items-center gap-2">
              <label className="sub mr-1.5">Mode</label>
              <select
                className="btn small"
                value={mode}
                onChange={e => setModeAndReset(e.target.value as any)}
              >
                <option value="pvp">2 Players (local)</option>
                <option value="cpu">Play CPU</option>
              </select>
            </div>

            {mode === "cpu" && (
              <div className="flex">
                <select
                  className="btn small"
                  value={aiPlayer}
                  onChange={e => setAiAndReset(e.target.value as any)}
                >
                  <option value="O">CPU: O (play X)</option>
                  <option value="X">CPU: X (play O)</option>
                </select>

                <select
                  className="btn small"
                  value={difficulty}
                  onChange={e => setDifficulty(e.target.value as any)}
                >
                  <option value="easy">Easy</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            )}

            <div
              className="flex items-center min-[1100px]:flex-1
            "
            >
              <button className="btn small" onClick={restart}>
                Restart
              </button>
              <button className="btn small" onClick={toggleTheme}>
                Toggle Theme
              </button>
              <button
                className="btn small"
                onClick={() => {
                  setSoundOn(s => {
                    const next = !s;
                    try {
                      localStorage.setItem("sound", next ? "on" : "off");
                    } catch {}
                    return next;
                  });
                }}
              >
                {soundOn ? "Sound: On" : "Sound: Off"}
              </button>
            </div>
          </div>
        </div>

        <Board
          squares={squares}
          onClick={handleClick}
          winningLine={result?.line ?? []}
          xIsNext={xIsNext}
        />
      </section>

      <aside className="sidebar panel">
        <div className="mb-2 flex items-center justify-between">
          <div className="font-bold">Moves</div>
          <div className="sub">History ({history.length})</div>
        </div>

        <div className="moves">
          {history.length === 0 && (
            <div className="sub">No moves yet — play to begin!</div>
          )}
          {history.map((_h, idx) => (
            <button key={idx} className="btn small" onClick={() => jumpTo(idx)}>
              Go to move #{idx + 1}
            </button>
          ))}
        </div>

        <div className="h-2.5" />

        <div className="sub mt-2">
          Tip: Try <strong>Hard</strong> AI — it uses minimax. Sound and theme
          choices persist.
        </div>
      </aside>
    </div>
  );
}
