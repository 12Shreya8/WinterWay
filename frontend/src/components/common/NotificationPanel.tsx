import React from 'react';
import { BellOff } from 'lucide-react';
import { Link } from 'react-router-dom';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="ww-glass-panel ww-glass-panel--strong ww-animate-enter"
      role="region"
      aria-label="Notifications"
      style={{
        position: 'absolute',
        right: 0,
        top: 'calc(100% + 10px)',
        width: 'min(360px, 90vw)',
        padding: '18px',
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.55)',
          paddingBottom: '10px',
        }}
      >
        <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>
          Weather & Safety Alerts
        </span>
        <span className="ww-badge ww-badge--neutral">Offline</span>
      </div>

      <div
        style={{
          padding: '18px 12px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <BellOff size={22} color="#5f708d" />
        <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>
          No live notifications available
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
          Real-time weather alerts and community notifications will appear here once
          backend services are connected.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '8px',
          borderTop: '1px solid rgba(255, 255, 255, 0.55)',
          paddingTop: '10px',
        }}
      >
        <Link
          to="/winter-intelligence/alerts"
          onClick={onClose}
          className="ww-btn ww-btn--secondary ww-btn--sm"
        >
          Weather Alerts
        </Link>
        <Link
          to="/settings/notifications"
          onClick={onClose}
          className="ww-btn ww-btn--ghost ww-btn--sm"
        >
          Preferences
        </Link>
      </div>
    </div>
  );
};
