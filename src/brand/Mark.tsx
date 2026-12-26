// A U built from rack units, with one of them pulled out. Keep data-mark: the favicon and mark-512.png are made from it.
const W = 19;
const H = 8.6;
const rows = [9, 19.2, 29.4, 39.6];

export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg data-mark className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="12" style={{ fill: "var(--bg)" }} />
      <g style={{ fill: "var(--text)" }}>
        {rows.map((y) => (
          <rect key={`l${y}`} x="7" y={y} width={W} height={H} rx="1" />
        ))}
        {rows.slice(1).map((y) => (
          <rect key={`r${y}`} x="34" y={y} width={W} height={H} rx="1" />
        ))}
        <rect x="7" y="49.800" width="46" height={H} rx="1" />
      </g>
      <rect x="41" y="7.500" width={W} height={H} rx="1" style={{ fill: "var(--accent)" }} />
    </svg>
  );
}
