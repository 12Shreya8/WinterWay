import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  badge?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  badge,
  actions,
}) => {
  return (
    <div
      className="ww-glass-panel ww-animate-enter"
      style={{
        padding: '20px 24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
      }}
    >
      <div style={{ minWidth: 0, flex: '1 1 320px' }}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px',
              fontSize: '0.8rem',
              color: 'var(--ww-ink-muted)',
              marginBottom: '6px',
            }}
          >
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && <ChevronRight size={14} />}
                {crumb.to ? (
                  <Link
                    to={crumb.to}
                    style={{
                      fontWeight: 500,
                      color: 'var(--ww-ink-secondary)',
                    }}
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span style={{ fontWeight: 600, color: 'var(--ww-ink-primary)' }}>
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <h1
            style={{
              fontSize: 'clamp(1.35rem, 2vw, 1.75rem)',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--ww-ink-primary)',
            }}
          >
            {title}
          </h1>
          {badge && <span className="ww-badge ww-badge--blue">{badge}</span>}
        </div>

        {subtitle && (
          <p
            style={{
              marginTop: '6px',
              fontSize: '0.94rem',
              color: 'var(--ww-ink-secondary)',
              lineHeight: 1.5,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
};
