import React, { useMemo } from 'react';
import { useWinterWay } from '../../context/WinterWayContext';

export const SnowfallOverlay: React.FC<{ subtle?: boolean }> = ({ subtle = true }) => {
  const { snowfallEnabled } = useWinterWay();

  const flakes = useMemo(
    () =>
      Array.from({ length: subtle ? 18 : 28 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 37 + 11) % 100}%`,
        size: 3 + (idx % 4),
        duration: `${11 + (idx % 7) * 2.2}s`,
        delay: `${-(idx % 9) * 1.4}s`,
        opacity: subtle ? 0.35 + (idx % 3) * 0.12 : 0.55 + (idx % 3) * 0.15,
      })),
    [subtle]
  );

  if (!snowfallEnabled) return null;

  return (
    <div className="ww-snow-layer" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="ww-snowflake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  );
};
