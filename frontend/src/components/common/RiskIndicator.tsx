import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface RiskCategorySlot {
  label: string;
  icon?: React.ReactNode;
  statusText: string;
}

interface RiskIndicatorProps {
  title?: string;
  overallLabel?: string;
  categories: RiskCategorySlot[];
  footerNote?: string;
}

export const RiskIndicator: React.FC<RiskIndicatorProps> = ({
  title = 'Assessment Pending',
  overallLabel = 'Unavailable',
  categories,
  footerNote,
}) => {
  return (
    <div className="ww-risk-indicator-grid">
      {/* Ring Gauge Placeholder matching Reference Image 3 */}
      <div
        style={{
          width: 142,
          height: 142,
          margin: '0 auto',
          borderRadius: '50%',
          background:
            'conic-gradient(rgba(141,185,240,0.45) 0deg 140deg, rgba(245,182,158,0.45) 140deg 260deg, rgba(233,232,248,0.65) 260deg 360deg)',
          padding: '13px',
          display: 'grid',
          placeItems: 'center',
          boxShadow: 'inset 0 2px 10px rgba(26,41,66,0.08)',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: 'rgba(246, 246, 253, 0.92)',
            border: '1px solid rgba(255,255,255,0.8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '10px',
            gap: '4px',
          }}
        >
          <ShieldAlert size={18} color="#5e95dd" />
          <span style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.15 }}>
            {overallLabel}
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--ww-ink-muted)' }}>
            {title}
          </span>
        </div>
      </div>

      {/* Category Rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {categories.map((cat) => (
          <div
            key={cat.label}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(115px, 145px) 1fr auto',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                fontSize: '0.86rem',
                fontWeight: 600,
                color: 'var(--ww-ink-primary)',
              }}
            >
              {cat.icon}
              {cat.label}
            </span>
            <div
              style={{
                height: 8,
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.65)',
                border: '1px solid rgba(255,255,255,0.85)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '0%',
                  height: '100%',
                  background: 'var(--ww-gradient-primary)',
                }}
              />
            </div>
            <span
              style={{
                fontSize: '0.76rem',
                fontWeight: 600,
                color: 'var(--ww-ink-muted)',
                whiteSpace: 'nowrap',
              }}
            >
              {cat.statusText}
            </span>
          </div>
        ))}
        {footerNote && (
          <p style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)', marginTop: 2 }}>
            {footerNote}
          </p>
        )}
      </div>
      <style>{`
        .ww-risk-indicator-grid {
          display: grid;
          grid-template-columns: minmax(135px, 160px) 1fr;
          gap: 18px;
          align-items: center;
        }
        @media (max-width: 560px) {
          .ww-risk-indicator-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
