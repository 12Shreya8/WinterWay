import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from 'lucide-react';

interface MapLayerOption {
  id: string;
  label: string;
}

interface MapViewportProps {
  title: string;
  subtitle: string;
  providerNotice: string;
  height?: number;
  layers?: MapLayerOption[];
  activeLayers?: string[];
  onToggleLayer?: (id: string) => void;
  originLabel?: string;
  destinationLabel?: string;
  overlayPanel?: React.ReactNode;
}

export const MapViewport: React.FC<MapViewportProps> = ({
  title,
  subtitle,
  providerNotice,
  height = 480,
  layers = [
    { id: 'fog', label: 'Fog Visibility Layer' },
    { id: 'snow', label: 'Snow Accumulation Layer' },
    { id: 'hazards', label: 'Community Hazards' },
  ],
  activeLayers,
  onToggleLayer,
  originLabel,
  destinationLabel,
  overlayPanel,
}) => {
  const [zoom, setZoom] = useState(6);
  const [expanded, setExpanded] = useState(false);
  const [internalLayers, setInternalLayers] = useState<string[]>(['fog', 'hazards']);
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [centerNotice, setCenterNotice] = useState<string | null>(null);
  const layerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showLayerMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (layerMenuRef.current && !layerMenuRef.current.contains(e.target as Node)) {
        setShowLayerMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLayerMenu(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showLayerMenu]);

  const selectedLayers = activeLayers ?? internalLayers;
  const toggleLayer = (id: string) => {
    if (onToggleLayer) {
      onToggleLayer(id);
      return;
    }
    setInternalLayers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div
      className="ww-glass-panel"
      style={{
        position: 'relative',
        width: '100%',
        minHeight: expanded ? 620 : height,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background:
          'linear-gradient(145deg, rgba(214, 226, 248, 0.72) 0%, rgba(233, 232, 248, 0.65) 55%, rgba(245, 209, 196, 0.52) 100%)',
      }}
    >
      {/* Subtle Topographic Coordinate Grid Canvas (Ready for Leaflet / Mapbox / Google Maps mount) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(94, 149, 221, 0.14) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(94, 149, 221, 0.14) 1px, transparent 1px)
          `,
          backgroundSize: `${28 + zoom * 3}px ${28 + zoom * 3}px`,
          transition: 'background-size 180ms ease',
        }}
      />

      {/* Top Map Toolbar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '16px 18px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div
          className="ww-glass-panel ww-glass-panel--strong"
          style={{ padding: '10px 16px', borderRadius: '14px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={17} color="#28589a" />
            <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>{title}</span>
            <span className="ww-badge ww-badge--peach">Provider Pending</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', marginTop: 3 }}>
            {subtitle}
          </p>
        </div>

        {/* Interactive Map Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div ref={layerMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              className="ww-btn ww-btn--secondary ww-btn--sm"
              onClick={() => setShowLayerMenu((v) => !v)}
            >
              <Layers size={15} />
              Layers ({selectedLayers.length})
            </button>
            {showLayerMenu && (
              <div
                className="ww-glass-panel ww-glass-panel--strong"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  minWidth: 230,
                  padding: '12px',
                  zIndex: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ww-ink-muted)' }}>
                  Map Overlay Toggles
                </div>
                {layers.map((layer) => (
                  <label
                    key={layer.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedLayers.includes(layer.id)}
                      onChange={() => toggleLayer(layer.id)}
                    />
                    {layer.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            onClick={() =>
              setCenterNotice('Location services require browser geolocation or backend map API.')
            }
            title="Center map on current location"
          >
            <LocateFixed size={15} />
            Locate
          </button>

          <div
            className="ww-glass-panel ww-glass-panel--strong"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: '999px',
              padding: '2px 4px',
              gap: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(2, z - 1))}
              aria-label="Zoom out"
              style={{
                border: 'none',
                background: 'transparent',
                padding: '6px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Minus size={14} />
            </button>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, minWidth: 34, textAlign: 'center' }}>
              {zoom}x
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(18, z + 1))}
              aria-label="Zoom in"
              style={{
                border: 'none',
                background: 'transparent',
                padding: '6px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Collapse map' : 'Expand map'}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Center Map Canvas Slot */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          margin: 'auto 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '12px',
        }}
      >
        <div
          className="ww-glass-panel ww-glass-panel--strong"
          style={{
            maxWidth: 520,
            padding: '24px 28px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '16px',
              background: 'var(--ww-gradient-primary)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--ww-ink-primary)',
            }}
          >
            <MapPin size={24} />
          </div>
          <h3 style={{ fontSize: '1.06rem', fontWeight: 700 }}>
            Interactive Map Viewport Ready for Integration
          </h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.5 }}>
            {providerNotice}
          </p>

          {(originLabel || destinationLabel) && (
            <div
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.6)',
                fontSize: '0.83rem',
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                <strong>Origin:</strong> {originLabel || 'Not specified'}
              </span>
              <span>
                <strong>Destination:</strong> {destinationLabel || 'Not specified'}
              </span>
            </div>
          )}

          {centerNotice && (
            <div
              style={{
                fontSize: '0.8rem',
                color: '#5e2c19',
                background: 'rgba(245, 182, 158, 0.35)',
                padding: '6px 12px',
                borderRadius: '999px',
              }}
            >
              {centerNotice}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Status / Optional Overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {layers.map((layer) => {
            const active = selectedLayers.includes(layer.id);
            return (
              <span
                key={layer.id}
                className={`ww-badge ${active ? 'ww-badge--blue' : 'ww-badge--neutral'}`}
              >
                {layer.label}: {active ? 'Layer Ready' : 'Hidden'}
              </span>
            );
          })}
        </div>
        {overlayPanel}
      </div>
    </div>
  );
};
