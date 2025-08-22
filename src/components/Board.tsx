import Square from "./Square";
import type { FC } from "react";

type Value = "X" | "O" | null;

const Board: FC<{
  squares: Value[];
  onClick: (i: number) => void;
  winningLine?: number[];
  xIsNext?: boolean;
}> = ({ squares, onClick, winningLine = [], xIsNext = true }) => {
  const winSet = new Set(winningLine);
  return (
    <div className="board">
      {squares.map((v, i) => (
        <Square
          key={i}
          value={v}
          onClick={() => onClick(i)}
          highlight={winSet.has(i)}
          preview={v ? undefined : xIsNext ? "X" : "O"}
        />
      ))}
    </div>
  );
};

export default Board;
