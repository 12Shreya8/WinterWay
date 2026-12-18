import React from 'react';
import { CloudOff, Droplets, Eye, RefreshCw, Wind } from 'lucide-react';
import { DataStatus } from '../../types/winterway';
import { useWinterWay } from '../../context/WinterWayContext';

interface WeatherPanelProps {
  status: DataStatus;
  locationLabel?: string;
  onRefresh?: () => void;
  compact?: boolean;
}

export const WeatherPanel: React.FC<WeatherPanelProps> = ({
  status,
  locationLabel,
  onRefresh,
  compact = false,
}) => {
  const { profile } = useWinterWay();
  const tempUnit = profile.preferredUnitSystem === 'imperial' ? '°F' : '°C';
  return (
    <div
      className="ww-glass-panel ww-glass-panel--blue"
      style={{
        padding: compact ? '16px 18px' : '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        minWidth: compact ? 250 : 280,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.55)',
              border: '1px solid rgba(255, 255, 255, 0.78)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--ww-powder-blue-deep)',
            }}
          >
            <CloudOff size={24} />
          </div>
          <div>
            <div style={{ fontSize: '1.35rem', fontWeight: 700, lineHeight: 1.1 }}>
              {status === 'loading' ? 'Checking...' : `-- ${tempUnit}`}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', marginTop: 2 }}>
              {status === 'loading'
                ? 'Requesting weather provider'
                : 'Weather data unavailable'}
            </div>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh weather status"
            className="ww-btn ww-btn--ghost ww-btn--sm"
            style={{ padding: '7px 10px' }}
          >
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '10px',
          paddingTop: '10px',
          borderTop: '1px solid rgba(255, 255, 255, 0.45)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Eye size={15} color="#28589a" />
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ww-ink-muted)' }}>Visibility</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Unavailable</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Droplets size={15} color="#28589a" />
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ww-ink-muted)' }}>Humidity</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Unavailable</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Wind size={15} color="#28589a" />
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ww-ink-muted)' }}>Wind</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>Unavailable</div>
          </div>
        </div>
      </div>

      <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)' }}>
        {locationLabel && locationLabel !== 'No location selected'
          ? `Awaiting live feed for ${locationLabel}.`
          : 'Connect a weather provider and select a location for live readings.'}
      </div>
    </div>
  );
};
