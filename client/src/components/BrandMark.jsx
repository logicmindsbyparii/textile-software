import React from 'react';

// TanaBana mark: two warp threads (tana, gold) interlaced with two weft threads (bana).
// Plain weave: at each crossing the thread on top alternates, with a hairline gap
// (drawn in the background colour) so the over/under reads at small sizes.
const LANES = [8.5, 15.5];
const T = 4.2; // thread width

export default function BrandMark({
  className = 'w-6 h-6',
  weft = 'currentColor',
  warp = '#D4AD5B',
  gap = '#0A3540',
}) {
  const half = T / 2;
  const crossings = LANES.flatMap((y, row) => LANES.map((x, col) => ({ x, y, weftOver: (row + col) % 2 === 1 })));

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {LANES.map((y) => (
        <rect key={`w${y}`} x="3" y={y - half} width="18" height={T} rx={half} fill={weft} />
      ))}
      {LANES.map((x) => (
        <rect key={`p${x}`} x={x - half} y="3" width={T} height="18" rx={half} fill={warp} />
      ))}
      {crossings.map(({ x, y, weftOver }) =>
        weftOver ? (
          <g key={`${x}-${y}`}>
            <rect x={x - half - 1} y={y - half} width={T + 2} height={T} fill={gap} />
            <rect x={x - half - 1} y={y - half} width={T + 2} height={T} fill={weft} />
            <rect x={x - half - 1} y={y - half} width="1" height={T} fill={gap} />
            <rect x={x + half} y={y - half} width="1" height={T} fill={gap} />
          </g>
        ) : (
          <g key={`${x}-${y}`}>
            <rect x={x - half} y={y - half - 1} width={T} height="1" fill={gap} />
            <rect x={x - half} y={y + half} width={T} height="1" fill={gap} />
          </g>
        )
      )}
    </svg>
  );
}
