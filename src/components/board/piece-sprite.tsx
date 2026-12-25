"use client";

import { defaultPieces } from "react-chessboard";

export function PieceSprite() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      {Object.entries(defaultPieces).map(([code, render]) => (
        <symbol key={code} id={`piece-${code}`} viewBox="0 0 45 45">
          {render()}
        </symbol>
      ))}
    </svg>
  );
}
