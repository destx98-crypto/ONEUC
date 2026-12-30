'use client';

/**
 * 100% rangli aylana (donut) grafik komponenti.
 * Har bir bo'lak ustiga bosish orqali batafsil ko'rish yoki drill-down qilish mumkin.
 */
export default function DonutChart({
  segments = [],
  size = 228,
  strokeWidth = 30,
  centerTitle = '',
  centerValue = '',
  centerSub = '',
  activeKey = null,
  onSelect = null,
}) {
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  const visible = segments.filter((s) => Number(s.value) > 0);
  const total = visible.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  const gap = visible.length > 1 ? 4 : 0;

  let cumulative = 0;
  const arcs = total > 0
    ? visible.map((seg) => {
        const fraction = (Number(seg.value) || 0) / total;
        const rawLen = fraction * circumference;
        const drawLen = Math.max(gap > 0 ? 4 : rawLen, rawLen - gap);
        const offset = -cumulative;
        cumulative += rawLen;
        return {
          ...seg,
          drawLen,
          offset,
          isActive: activeKey === seg.key,
          isDimmed: activeKey !== null && activeKey !== seg.key,
        };
      })
    : [];

  return (
    <div className="donut-wrap" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="donut-svg"
        role="img"
        aria-label={centerTitle || 'Statistika grafigi'}
      >
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#EEF2ED"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={arc.isActive ? strokeWidth + 6 : strokeWidth}
              strokeDasharray={`${arc.drawLen} ${circumference}`}
              strokeDashoffset={arc.offset}
              strokeLinecap="butt"
              opacity={arc.isDimmed ? 0.35 : 1}
              className={onSelect ? 'donut-slice clickable' : 'donut-slice'}
              onClick={onSelect ? () => onSelect(arc.key) : undefined}
            >
              <title>{`${arc.label}: ${arc.pct}%`}</title>
            </circle>
          ))}
        </g>
      </svg>
      <div className="donut-center">
        {centerTitle && <span className="donut-center-label">{centerTitle}</span>}
        {centerValue && <b className="donut-center-val num">{centerValue}</b>}
        {centerSub && <span className="donut-center-sub num">{centerSub}</span>}
      </div>
    </div>
  );
}
