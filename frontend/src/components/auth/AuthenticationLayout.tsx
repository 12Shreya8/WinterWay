import React from 'react';
import { Link } from 'react-router-dom';
import { CloudFog, Mouse, ShieldCheck, Snowflake, Users } from 'lucide-react';
import heroBg from '../../../images/background image to use.jpg';
import { BrandLogo } from '../common/BrandLogo';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import '../../styles/auth.css';

interface AuthenticationLayoutProps {
  children: React.ReactNode;
}

export const AuthenticationLayout: React.FC<AuthenticationLayoutProps> = ({
  children,
}) => {
  return (
    <div
      className="ww-auth-shell"
      style={{
        backgroundImage: `url("${heroBg}")`,
      }}
    >
      <SnowfallOverlay subtle />

      {/* Top Branding Bar */}
      <header className="ww-auth-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <Link to="/home" aria-label="WinterWay Home">
            <BrandLogo variant="light" size="lg" />
          </Link>
          <Link
            to="/home"
            className="ww-btn ww-btn--ghost ww-btn--sm"
            style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.45)' }}
          >
            Explore Landing Page
          </Link>
        </div>

        <div className="ww-auth-tagline">
          <span>Travel Smart. Stay Safe.</span>
          <span className="ww-auth-tagline-line" />
        </div>
      </header>

      {/* Main Split-Screen Composition */}
      <main className="ww-auth-grid">
        <section className="ww-auth-hero">
          <h1 className="ww-auth-headline">
            Understand the Conditions.
            <br />
            Assess the Risks.
            <br />
            <span className="ww-auth-headline-accent">Travel Prepared.</span>
          </h1>

          <p className="ww-auth-subcopy">
            Your intelligent winter travel and safety assistant for a safer journey.
          </p>

          <div className="ww-auth-features">
            <Link to="/winter-intelligence/fog" className="ww-auth-feature-tile">
              <CloudFog size={28} strokeWidth={1.8} />
              <span>Fog Mode</span>
            </Link>
            <Link to="/winter-intelligence/snow" className="ww-auth-feature-tile">
              <Snowflake size={28} strokeWidth={1.8} />
              <span>Snow Mode</span>
            </Link>
            <Link to="/winter-intelligence/combined" className="ww-auth-feature-tile">
              <ShieldCheck size={28} strokeWidth={1.8} />
              <span>Real-Time Risk Assessment</span>
            </Link>
            <Link to="/winterwatch/map" className="ww-auth-feature-tile">
              <Users size={28} strokeWidth={1.8} />
              <span>Community Alerts</span>
            </Link>
          </div>
        </section>

        <section className="ww-auth-card ww-animate-enter">{children}</section>
      </main>

      {/* Bottom Scroll / Explore Cue */}
      <footer className="ww-auth-bottom">
        <Link
          to="/home"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            color: '#FFFFFF',
            fontSize: '0.9rem',
            fontWeight: 500,
            textShadow: '0 2px 8px rgba(18, 30, 54, 0.35)',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.65)',
              background: 'rgba(255,255,255,0.14)',
            }}
          >
            <Mouse size={15} />
          </span>
          <span style={{ opacity: 0.7 }}>|</span>
          <span>Scroll to explore WinterWay</span>
        </Link>

        <Link
          to="/dashboard"
          style={{
            color: 'rgba(255,255,255,0.9)',
            fontSize: '0.86rem',
            fontWeight: 600,
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          Preview Application Interface →
        </Link>
      </footer>
    </div>
  );
};
