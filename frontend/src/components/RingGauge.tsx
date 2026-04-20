export function RingGauge({
  value,
  max,
  size = 120,
  stroke = 10,
  color = "#00d4ff",
  label,
  sublabel,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  label: string;
  sublabel?: string;
}) {
  const pct = Math.min(value / max, 1);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = pct * c;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#1f2942"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${dash} ${c - dash}`}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="text-center">
        <p className="font-mono text-lg font-bold text-text">{label}</p>
        {sublabel && <p className="text-xs text-text-mute font-mono">{sublabel}</p>}
      </div>
    </div>
  );
}
