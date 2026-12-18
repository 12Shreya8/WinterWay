import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  CloudFog,
  Compass,
  Menu,
  Radar,
  Route,
  ShieldCheck,
  Snowflake,
  Users,
  X,
} from 'lucide-react';
import heroBg from '../../images/background image to use.jpg';
import { BrandLogo } from '../components/common/BrandLogo';
import { SnowfallOverlay } from '../components/common/SnowfallOverlay';
import { GlassPanel } from '../components/common/GlassPanel';

export const HomePage: React.FC = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundImage: `url("${heroBg}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
        position: 'relative',
      }}
    >
      <SnowfallOverlay subtle />

      {/* Sticky Top Public Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          padding: '14px clamp(16px, 4vw, 56px)',
          background: 'rgba(138, 168, 218, 0.36)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.42)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            width: '100%',
          }}
        >
          <Link to="/home" aria-label="WinterWay Home">
            <BrandLogo variant="light" size="md" />
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="ww-public-nav-desktop"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              color: '#FFFFFF',
              fontSize: '0.92rem',
              fontWeight: 600,
            }}
          >
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              style={navLinkButtonStyle}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-modes')}
              style={navLinkButtonStyle}
            >
              Fog &amp; Snow Modes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('journey-winterwatch')}
              style={navLinkButtonStyle}
            >
              Journey &amp; WinterWatch
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              style={navLinkButtonStyle}
            >
              How It Works
            </button>
            <Link to="/dashboard" style={{ color: '#FFFFFF' }}>
              App Preview
            </Link>
          </nav>

          <div
            className="ww-public-nav-desktop"
            style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
          >
            <Link
              to="/signin"
              className="ww-btn ww-btn--ghost ww-btn--sm"
              style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.55)' }}
            >
              Sign In
            </Link>
            <Link to="/signup" className="ww-btn ww-btn--primary ww-btn--sm">
              Get Started
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="ww-public-nav-toggle"
            onClick={() => setMobileNavOpen((v) => !v)}
            style={{
              background: 'rgba(255,255,255,0.22)',
              border: '1px solid rgba(255,255,255,0.5)',
              borderRadius: '10px',
              padding: '8px',
              color: '#FFFFFF',
              display: 'none',
            }}
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileNavOpen && (
          <div
            className="ww-glass-panel ww-glass-panel--strong ww-animate-enter"
            style={{
              marginTop: '12px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              className="ww-btn ww-btn--ghost ww-btn--sm"
              style={{ justifyContent: 'flex-start' }}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-modes')}
              className="ww-btn ww-btn--ghost ww-btn--sm"
              style={{ justifyContent: 'flex-start' }}
            >
              Fog &amp; Snow Modes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('journey-winterwatch')}
              className="ww-btn ww-btn--ghost ww-btn--sm"
              style={{ justifyContent: 'flex-start' }}
            >
              Journey &amp; WinterWatch
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="ww-btn ww-btn--ghost ww-btn--sm"
              style={{ justifyContent: 'flex-start' }}
            >
              How It Works
            </button>
            <Link to="/dashboard" className="ww-btn ww-btn--secondary ww-btn--sm">
              Open App Preview
            </Link>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <Link to="/signin" className="ww-btn ww-btn--secondary ww-btn--sm" style={{ flex: 1 }}>
                Sign In
              </Link>
              <Link to="/signup" className="ww-btn ww-btn--primary ww-btn--sm" style={{ flex: 1 }}>
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Full-Screen Winter Hero Section */}
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          minHeight: 'calc(100vh - 70px)',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          padding: 'clamp(36px, 6vw, 72px) clamp(20px, 5vw, 72px)',
          background:
            'linear-gradient(180deg, rgba(22, 37, 66, 0.24) 0%, rgba(22, 37, 66, 0.08) 65%, rgba(233, 232, 248, 0.35) 100%)',
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '36px',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: 680 }}>
            <span
              className="ww-badge ww-badge--lavender"
              style={{ alignSelf: 'flex-start', padding: '6px 14px', fontSize: '0.82rem' }}
            >
              <Snowflake size={14} color="#28589a" />
              Intelligent Winter Travel &amp; Safety Assistant
            </span>

            <h1
              style={{
                fontSize: 'clamp(2.3rem, 4.6vw, 4rem)',
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.025em',
                color: '#FFFFFF',
                textShadow: '0 4px 20px rgba(20, 34, 60, 0.36)',
              }}
            >
              Understand the Conditions.
              <br />
              Assess the Risks.
              <br />
              <span style={{ color: '#F5B69E' }}>Travel Prepared.</span>
            </h1>

            <p
              style={{
                fontSize: 'clamp(1rem, 1.35vw, 1.2rem)',
                lineHeight: 1.6,
                color: 'rgba(255, 255, 255, 0.95)',
                maxWidth: 590,
                textShadow: '0 2px 10px rgba(20, 34, 60, 0.32)',
              }}
            >
              WinterWay unifies fog and snow corridor monitoring, route-level risk
              assessment, vehicle winter readiness, and community hazard awareness into
              one calm, dependable travel companion.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '6px' }}>
              <Link to="/signup" className="ww-btn ww-btn--primary" style={{ padding: '14px 28px' }}>
                <span>Get Started</span>
                <ArrowRight size={18} />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('overview')}
                className="ww-btn ww-btn--secondary"
                style={{ padding: '14px 26px' }}
              >
                Learn More
              </button>
              <Link
                to="/dashboard"
                className="ww-btn ww-btn--ghost"
                style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.6)', padding: '14px 24px' }}
              >
                Preview Platform UI
              </Link>
            </div>
          </div>

          {/* Hero Capability Overview Panel */}
          <GlassPanel variant="strong" padding="28px" style={{ maxWidth: 540, justifySelf: 'end', width: '100%' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  WinterWay Core Modules
                </span>
                <span className="ww-badge ww-badge--blue">Travel Smart. Stay Safe.</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '12px',
                }}
              >
                <Link to="/winter-intelligence/fog" className="ww-glass-tile" style={{ padding: '16px' }}>
                  <CloudFog size={22} color="#28589a" />
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: 8 }}>Fog Mode</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Visibility thresholds &amp; dense-fog corridor guidance.
                  </p>
                </Link>
                <Link to="/winter-intelligence/snow" className="ww-glass-tile" style={{ padding: '16px' }}>
                  <Snowflake size={22} color="#28589a" />
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: 8 }}>Snow Mode</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Snow accumulation, icing &amp; traction awareness.
                  </p>
                </Link>
                <Link to="/journey-planner/plan" className="ww-glass-tile" style={{ padding: '16px' }}>
                  <Route size={22} color="#28589a" />
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: 8 }}>Journey Planner</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Route selection, alternatives &amp; risk overlays.
                  </p>
                </Link>
                <Link to="/winterwatch/map" className="ww-glass-tile" style={{ padding: '16px' }}>
                  <Users size={22} color="#8c442b" />
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: 8 }}>WinterWatch</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Community hazard mapping &amp; incident reporting.
                  </p>
                </Link>
              </div>
            </div>
          </GlassPanel>
        </div>
      </section>

      {/* Content Sections over Frosted Backdrop */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '48px clamp(20px, 5vw, 72px) 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
          background:
            'linear-gradient(180deg, rgba(233, 232, 248, 0.35) 0%, rgba(164, 188, 226, 0.48) 100%)',
          backdropFilter: 'blur(10px)',
        }}
      >
        {/* WinterWay Introduction */}
        <section id="overview">
          <GlassPanel variant="strong" padding="32px">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '28px',
                alignItems: 'center',
              }}
            >
              <div>
                <span className="ww-badge ww-badge--blue">About the Platform</span>
                <h2 style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.1rem)', fontWeight: 800, marginTop: 12 }}>
                  Built for Predictable Decisions in Unpredictable Winter Weather
                </h2>
                <p style={{ marginTop: 12, color: 'var(--ww-ink-secondary)', lineHeight: 1.65 }}>
                  Sudden fog banks, black ice, and mountain snowfall change road safety
                  conditions within minutes. WinterWay brings together environmental
                  intelligence, vehicle capability checks, and corridor-level awareness so
                  drivers can evaluate risk before departing.
                </p>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '14px',
                }}
              >
                <div className="ww-glass-tile" style={{ padding: '18px' }}>
                  <ShieldCheck size={22} color="#28589a" />
                  <h4 style={{ marginTop: 8, fontWeight: 700 }}>Transparent Data</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Clear distinction between verified telemetry and unconfigured providers.
                  </p>
                </div>
                <div className="ww-glass-tile" style={{ padding: '18px' }}>
                  <Car size={22} color="#28589a" />
                  <h4 style={{ marginTop: 8, fontWeight: 700 }}>Vehicle-Aware</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                    Matches winter readiness checks with tyres, ABS, traction control, and AWD/4WD.
                  </p>
                </div>
              </div>
            </div>
          </GlassPanel>
        </section>

        {/* Fog Mode & Snow Mode Overview */}
        <section
          id="intelligence-modes"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
          }}
        >
          <GlassPanel variant="blue" padding="28px">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '14px',
                  background: 'rgba(255,255,255,0.72)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <CloudFog size={24} color="#28589a" />
              </div>
              <div>
                <span className="ww-badge ww-badge--blue">Winter Intelligence</span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>Fog Mode Overview</h3>
              </div>
            </div>
            <p style={{ marginTop: 14, color: 'var(--ww-ink-secondary)', lineHeight: 1.6 }}>
              Dedicated visibility monitoring for low-lying valleys, bridges, and coastal
              highways. Designed to display real-time visibility readings, fog-prone area
              advisories, safe following-distance guidance, and targeted fog alerts.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link to="/winter-intelligence/fog" className="ww-btn ww-btn--secondary ww-btn--sm">
                Explore Fog Mode →
              </Link>
            </div>
          </GlassPanel>

          <GlassPanel variant="peach" padding="28px">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '14px',
                  background: 'rgba(255,255,255,0.72)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Snowflake size={24} color="#8c442b" />
              </div>
              <div>
                <span className="ww-badge ww-badge--peach">Winter Intelligence</span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>Snow Mode Overview</h3>
              </div>
            </div>
            <p style={{ marginTop: 14, color: 'var(--ww-ink-secondary)', lineHeight: 1.6 }}>
              Focused on snowfall intensity, ambient temperature drops near freezing, snow
              accumulation, and black-ice risk zones—paired with practical cold-weather
              braking and traction recommendations.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link to="/winter-intelligence/snow" className="ww-btn ww-btn--secondary ww-btn--sm">
                Explore Snow Mode →
              </Link>
            </div>
          </GlassPanel>
        </section>

        {/* Journey Planner & WinterWatch Introduction */}
        <section
          id="journey-winterwatch"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
          }}
        >
          <GlassPanel variant="strong" padding="28px">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Compass size={26} color="#28589a" />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Journey Planner</h3>
            </div>
            <p style={{ marginTop: 12, color: 'var(--ww-ink-secondary)', lineHeight: 1.6 }}>
              Enter your origin, destination, and vehicle profile to prepare route maps,
              compare alternative corridors by winter exposure, and manage saved journeys
              once mapping and routing providers are connected.
            </p>
            <div style={{ marginTop: 16 }}>
              <Link to="/journey-planner/plan" className="ww-btn ww-btn--primary ww-btn--sm">
                Open Journey Planner
              </Link>
            </div>
          </GlassPanel>

          <GlassPanel variant="strong" padding="28px">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Radar size={26} color="#8c442b" />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>WinterWatch Community</h3>
            </div>
            <p style={{ marginTop: 12, color: 'var(--ww-ink-secondary)', lineHeight: 1.6 }}>
              A community hazard mapping and incident-reporting workspace. View verified
              road hazards by category, submit structured hazard reports with photo/video
              previews, and track your submissions.
            </p>
            <div style={{ marginTop: 16 }}>
              <Link to="/winterwatch/map" className="ww-btn ww-btn--peach ww-btn--sm">
                Open WinterWatch
              </Link>
            </div>
          </GlassPanel>
        </section>

        {/* How WinterWay Works */}
        <section id="how-it-works">
          <GlassPanel variant="strong" padding="32px">
            <h2 style={{ fontSize: '1.55rem', fontWeight: 800, marginBottom: '20px' }}>
              How WinterWay Works
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '18px',
              }}
            >
              {[
                {
                  step: '01',
                  title: 'Configure Vehicle & Preferences',
                  desc: 'Record your vehicle specifications, tyre type, safety systems, and complete the winter readiness checklist.',
                },
                {
                  step: '02',
                  title: 'Review Fog & Snow Intelligence',
                  desc: 'Inspect visibility conditions, snowfall indicators, and weather alerts before heading out.',
                },
                {
                  step: '03',
                  title: 'Plan & Compare Routes',
                  desc: 'Evaluate corridor risk assessments and alternative routes tailored to winter road safety.',
                },
                {
                  step: '04',
                  title: 'Monitor Hazards & Emergency Access',
                  desc: 'Stay updated through WinterWatch community reports and keep emergency assistance access one click away.',
                },
              ].map((item) => (
                <div key={item.step} className="ww-glass-tile" style={{ padding: '20px' }}>
                  <span className="ww-badge ww-badge--peach">{item.step}</span>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginTop: 10 }}>{item.title}</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--ww-ink-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </GlassPanel>
        </section>

        {/* Footer */}
        <footer
          className="ww-glass-panel"
          style={{
            padding: '22px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <BrandLogo variant="dark" size="sm" />
            <span style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)' }}>
              © 2026 WinterWay — Intelligent Winter Travel &amp; Safety Assistant
            </span>
          </div>
          <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', fontSize: '0.86rem', fontWeight: 600 }}>
            <Link to="/signin">Sign In</Link>
            <Link to="/signup">Sign Up</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/emergency">Emergency Assistance</Link>
            <Link to="/settings/about">About WinterWay</Link>
          </div>
        </footer>
      </div>

      <style>{`
        @media (max-width: 920px) {
          .ww-public-nav-desktop {
            display: none !important;
          }
          .ww-public-nav-toggle {
            display: inline-grid !important;
            place-items: center;
          }
        }
      `}</style>
    </div>
  );
};

const navLinkButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#FFFFFF',
  fontSize: '0.92rem',
  fontWeight: 600,
  padding: 0,
};
