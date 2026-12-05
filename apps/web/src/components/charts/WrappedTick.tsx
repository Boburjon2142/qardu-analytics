import React from "react";

interface WrappedTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  /** Maximum characters per line before wrapping. */
  maxChars?: number;
  /** Maximum number of lines; the last line is truncated with an ellipsis. */
  maxLines?: number;
  fontSize?: number;
  /** Axis width and tick count, supplied by Recharts. */
  width?: number;
  visibleTicksCount?: number;
}

/** Splits text into lines on word boundaries (long single words are kept whole). */
export function wrapLabel(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(1, maxChars - 1))}…`;
    return kept;
  }
  return lines;
}

/** Recharts XAxis tick that wraps long category names onto several lines. */
export function WrappedTick({
  x = 0,
  y = 0,
  payload,
  maxChars,
  maxLines = 3,
  fontSize = 11,
  width,
  visibleTicksCount,
}: WrappedTickProps) {
  const full = payload?.value ?? "";
  // Without an explicit limit, use the room one category really has.
  const room = width && visibleTicksCount ? Math.floor(width / visibleTicksCount / (fontSize * 0.58)) : 14;
  const lines = wrapLabel(full, maxChars ?? Math.max(8, room), maxLines);
  return (
    <g transform={`translate(${x},${y})`}>
      <title>{full}</title>
      <text textAnchor="middle" fill="#64748B" fontSize={fontSize} fontWeight={500}>
        {lines.map((line, i) => (
          <tspan key={i} x={0} dy={i === 0 ? fontSize + 3 : fontSize + 2}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}
