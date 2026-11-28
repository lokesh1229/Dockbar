import React from "react";

interface SparklineProps {
  data: number[];
  width: number;
  height: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * Lightweight SVG sparkline – no library dependency.
 * Re-renders only when data reference changes (parent throttles updates).
 */
export const Sparkline: React.FC<SparklineProps> = React.memo(
  ({ data, width, height, color = "var(--accent)", strokeWidth = 1.5 }) => {
    if (data.length < 2) {
      return <svg width={width} height={height} />;
    }

    const max = Math.max(...data, 1);
    const step = width / (data.length - 1);

    const points = data
      .map((v, i) => {
        const x = i * step;
        const y = height - (v / max) * height;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        style={{ display: "block" }}
      >
        {/* Area fill */}
        <defs>
          <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          points={`0,${height} ${points} ${width},${height}`}
          fill="url(#spark-fill)"
          stroke="none"
        />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    );
  },
  (prev, next) =>
    prev.data === next.data &&
    prev.width === next.width &&
    prev.height === next.height
);
