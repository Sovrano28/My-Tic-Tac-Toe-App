import type { FC } from "react";

const XIcon = ({ size = 48 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden
  >
    <path
      d="M6 6L18 18"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6 18L18 6"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const OIcon = ({ size = 48 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden
  >
    <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2.5" />
  </svg>
);

const Square: FC<{
  value: "X" | "O" | null;
  onClick: () => void;
  highlight?: boolean;
  preview?: string;
}> = ({ value, onClick, highlight, preview }) => {
  const classes = ["square"];
  if (!value) classes.push("empty");
  if (value === "X") classes.push("x");
  if (value === "O") classes.push("o");
  if (highlight) classes.push("win");
  return (
    <button
      className={classes.join(" ")}
      onClick={onClick}
      data-preview={preview ?? ""}
      aria-label={`Square ${value ?? "empty"}`}
    >
      {value === "X" && <XIcon />}
      {value === "O" && <OIcon />}
      {!value && null}
    </button>
  );
};

export default Square;
