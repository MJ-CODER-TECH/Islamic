/**
 * Lightweight dependency-free SVG charts.
 * All series shown in the dashboard are placeholders until backend analytics
 * endpoints exist.
 */
export function LineChart({ data = [], height = 180, color = "#05603a", area = true }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100;
  const points = data.map((d, i) => {
    const x = data.length === 1 ? 0 : (i / (data.length - 1)) * w;
    const y = height - (d.value / max) * (height - 24) - 8;
    return [x, y];
  });
  const path = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
  const areaPath = `${path} L${w},${height} L0,${height} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label="Line chart">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1="0" x2={w} y1={height * f} y2={height * f} stroke="#eef1ef" strokeWidth="0.5" />
        ))}
        {area && <path d={areaPath} fill={color} opacity="0.08" />}
        <path d={path} fill="none" stroke={color} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        {points.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.2" fill={color} />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

export function BarChart({ data = [], color = "#0f9b64" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="flex h-44 items-end gap-2" role="img" aria-label="Bar chart">
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] font-medium text-slate-400">{d.value}</span>
            <div
              className="w-full rounded-t-md transition-all"
              style={{ height: `${(d.value / max) * 100}%`, backgroundColor: color, minHeight: 3 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({ data = [], size = 160 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Content distribution">
        <g transform="translate(70,70) rotate(-90)">
          <circle r={radius} fill="none" stroke="#f1f4f2" strokeWidth="18" />
          {data.map((d) => {
            const len = (d.value / total) * circumference;
            const el = (
              <circle
                key={d.label}
                r={radius}
                fill="none"
                stroke={d.color}
                strokeWidth="18"
                strokeDasharray={`${len} ${circumference - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </g>
        <text x="70" y="66" textAnchor="middle" className="fill-forest-900 text-[18px] font-semibold">
          {total}
        </text>
        <text x="70" y="82" textAnchor="middle" className="fill-slate-400 text-[9px]">
          items
        </text>
      </svg>
      <ul className="w-full space-y-1.5">
        {data.map((d) => (
          <li key={d.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
              {d.label}
            </span>
            <span className="font-semibold text-forest-900">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
