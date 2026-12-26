// The ring of peers with one lit peer on it. Keep data-mark: the favicon and mark-512.png are made from it.
export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg data-mark className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" style={{ fill: "var(--bg)" }} />
      <circle cx="31" cy="33" r="22" style={{ fill: "none", stroke: "var(--text)" }} strokeWidth="4" />
      <circle cx="46.500" cy="17.500" r="12" style={{ fill: "var(--bg)" }} />
      <circle cx="46.500" cy="17.500" r="7.500" style={{ fill: "var(--accent)" }} />
    </svg>
  );
}
