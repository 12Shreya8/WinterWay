import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Car,
  CloudOff,
  History,
  Lightbulb,
  MapPin,
  Navigation,
  Radio,
  Route,
  ShieldAlert,
  Snowflake,
  Users,
} from 'lucide-react';
import bannerBg from '../../images/background image to use.jpg';
import { useWinterWay } from '../context/WinterWayContext';
import { GlassPanel } from '../components/common/GlassPanel';
import { WeatherPanel } from '../components/common/WeatherPanel';
import { RiskIndicator } from '../components/common/RiskIndicator';
import { DataStateView } from '../components/common/DataStates';
import { DataStatus } from '../types/winterway';

const STATIC_TRAVEL_TIPS = [
  {
    title: 'Visibility in Dense Fog',
    text: 'Reduce speed gradually, switch to low-beam headlights and fog lamps, and increase following distance.',
  },
  {
    title: 'Black Ice Awareness',
    text: 'Bridges, shaded passes, and overpasses freeze first. Avoid abrupt steering or sudden braking.',
  },
  {
    title: 'Pre-Departure Readiness',
    text: 'Clear all windows, mirrors, and sensor housings before setting off and carry an emergency winter kit.',
  },
];

export const DashboardPage: React.FC = () => {
  const { profile, updateProfile, hasConfiguredVehicle, checklist, hazardDrafts } =
    useWinterWay();

  const [weatherStatus, setWeatherStatus] = useState<DataStatus>('unavailable');
  const [editingLocation, setEditingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState(
    profile.locationLabel === 'No location selected' ? '' : profile.locationLabel
  );
  const [tipIndex, setTipIndex] = useState(0);

  const completedChecklist = checklist.filter((c) => c.checked).length;

  const refreshWeather = () => {
    setWeatherStatus('loading');
    window.setTimeout(() => {
      setWeatherStatus('unavailable');
    }, 550);
  };

  const saveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      locationLabel: locationDraft.trim() || 'No location selected',
    });
    setEditingLocation(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
      {/* Top Hero Banner matching Image 3 */}
      <section
        className="ww-glass-panel ww-animate-enter ww-dash-hero"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '24px 26px',
          backgroundImage: `linear-gradient(95deg, rgba(233, 232, 248, 0.88) 0%, rgba(233, 232, 248, 0.56) 48%, rgba(233, 232, 248, 0.48) 100%), url("${bannerBg}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 56%',
          gap: '24px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <span className="ww-badge ww-badge--lavender" style={{ alignSelf: 'flex-start' }}>
            Frontend Preview • External Providers Pending
          </span>

          <h1
            style={{
              fontSize: 'clamp(1.65rem, 2.7vw, 2.35rem)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--ww-ink-primary)',
            }}
          >
            Welcome back, {profile.fullName}!
          </h1>

          <p style={{ fontSize: '1.05rem', color: 'var(--ww-ink-secondary)', fontWeight: 500 }}>
            Plan smarter. Travel safer.
          </p>

          {/* Interactive Location Selector */}
          <div style={{ marginTop: '4px' }}>
            {!editingLocation ? (
              <button
                type="button"
                onClick={() => setEditingLocation(true)}
                className="ww-btn ww-btn--ghost ww-btn--sm"
                style={{
                  background: 'rgba(255, 255, 255, 0.6)',
                  borderColor: 'rgba(255, 255, 255, 0.85)',
                }}
              >
                <MapPin size={15} color="#28589a" />
                <span>{profile.locationLabel}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--ww-ink-muted)' }}>
                  (Set location)
                </span>
              </button>
            ) : (
              <form
                onSubmit={saveLocation}
                style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', maxWidth: 440 }}
              >
                <input
                  type="text"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  placeholder="Enter city or corridor (e.g., Srinagar Highway)"
                  className="ww-input"
                  style={{ flex: '1 1 200px', padding: '8px 12px' }}
                />
                <button type="submit" className="ww-btn ww-btn--primary ww-btn--sm">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLocation(false)}
                  className="ww-btn ww-btn--secondary ww-btn--sm"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>

        <WeatherPanel
          status={weatherStatus}
          locationLabel={profile.locationLabel}
          onRefresh={refreshWeather}
        />
      </section>

      {/* 4-Column Quick Action Strip matching Image 3 */}
      <section className="ww-dash-actions">
        <Link to="/journey-planner/plan" className="ww-glass-tile ww-dash-action-card">
          <div className="ww-dash-action-icon">
            <Navigation size={22} color="#28589a" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Plan a Journey</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)' }}>
              Check route risks
            </div>
          </div>
          <ArrowRight size={17} color="#28589a" />
        </Link>

        <Link to="/winter-intelligence/combined" className="ww-glass-tile ww-dash-action-card">
          <div className="ww-dash-action-icon">
            <Snowflake size={22} color="#28589a" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Check Winter Conditions</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)' }}>
              Fog • Snow • More
            </div>
          </div>
          <ArrowRight size={17} color="#28589a" />
        </Link>

        <Link to="/vehicle/compatibility" className="ww-glass-tile ww-dash-action-card">
          <div className="ww-dash-action-icon">
            <Car size={22} color="#28589a" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Vehicle Compatibility</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)' }}>
              Know if you&apos;re ready
            </div>
          </div>
          <ArrowRight size={17} color="#28589a" />
        </Link>

        <Link
          to="/winter-intelligence/alerts"
          className="ww-glass-tile ww-dash-action-card"
          style={{ background: 'var(--ww-gradient-peach-panel)' }}
        >
          <div className="ww-dash-action-icon" style={{ background: 'rgba(255,255,255,0.65)' }}>
            <AlertTriangle size={22} color="#9c4221" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>View Alerts</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ww-ink-secondary)' }}>
              Stay informed
            </div>
          </div>
          <ArrowRight size={17} color="#28589a" />
        </Link>
      </section>

      {/* Main Middle Section: Risk Overview + Recent Hazard Reports + Upcoming Weather & Alerts */}
      <section className="ww-dash-middle">
        {/* Journey Risk Overview */}
        <GlassPanel padding="22px" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={19} color="#28589a" />
              Journey Risk Overview
            </h2>
            <Link
              to="/winter-intelligence/combined"
              style={{ fontSize: '0.84rem', fontWeight: 600, color: '#2b6cb0' }}
            >
              View Details →
            </Link>
          </div>

          <RiskIndicator
            overallLabel="Unavailable"
            title="API Pending"
            categories={[
              {
                label: 'Weather Risk',
                icon: <Snowflake size={15} color="#28589a" />,
                statusText: 'Unavailable',
              },
              {
                label: 'Route Risk',
                icon: <Route size={15} color="#28589a" />,
                statusText: 'Unavailable',
              },
              {
                label: 'Vehicle Status',
                icon: <Car size={15} color="#28589a" />,
                statusText: hasConfiguredVehicle
                  ? `${completedChecklist}/${checklist.length} Ready`
                  : 'Not Configured',
              },
              {
                label: 'Community Alerts',
                icon: <Users size={15} color="#28589a" />,
                statusText: 'Unavailable',
              },
            ]}
            footerNote="Live journey risk scoring requires weather, mapping, and hazard feed integration."
          />
        </GlassPanel>

        {/* Recent Hazard Reports */}
        <GlassPanel padding="22px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Radio size={19} color="#28589a" />
              Recent Hazard Reports
            </h2>
            <Link
              to="/winterwatch/recent"
              style={{ fontSize: '0.84rem', fontWeight: 600, color: '#2b6cb0' }}
            >
              View All →
            </Link>
          </div>

          <DataStateView
            status="unavailable"
            compact
            unavailableTitle="No verified hazard reports are currently available"
            unavailableDescription={
              hazardDrafts.length > 0
                ? `Community feed is offline. You currently have ${hazardDrafts.length} local unpublished draft(s) saved in WinterWatch.`
                : 'Live community road hazard reports will display here once WinterWatch backend services are connected.'
            }
          />

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 'auto' }}>
            <Link to="/winterwatch/map" className="ww-btn ww-btn--secondary ww-btn--sm">
              Open Hazard Map
            </Link>
            <Link to="/winterwatch/report" className="ww-btn ww-btn--peach ww-btn--sm">
              Report a Hazard
            </Link>
          </div>
        </GlassPanel>

        {/* Upcoming Weather & Weather Warning Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: '1.02rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={18} color="#28589a" />
                Upcoming Weather
              </h2>
              <Link
                to="/winter-intelligence/weather"
                style={{ fontSize: '0.8rem', fontWeight: 600, color: '#2b6cb0' }}
              >
                Full Forecast →
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
              {['Day 1', 'Day 2', 'Day 3'].map((slot) => (
                <div
                  key={slot}
                  className="ww-glass-tile"
                  style={{
                    padding: '12px 8px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{slot}</span>
                  <CloudOff size={18} color="#5f708d" />
                  <span style={{ fontSize: '0.76rem', color: 'var(--ww-ink-muted)' }}>
                    Unavailable
                  </span>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel
            variant="peach"
            padding="18px 20px"
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <AlertTriangle size={17} color="#8c442b" />
                Weather Warnings
              </span>
              <span className="ww-badge ww-badge--neutral">Unavailable</span>
            </div>
            <p style={{ fontSize: '0.83rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
              Official winter weather advisories are unavailable until external alert feeds
              are connected.
            </p>
            <Link
              to="/winter-intelligence/alerts"
              style={{ fontSize: '0.82rem', fontWeight: 700, color: '#5e2c19' }}
            >
              Open Weather Alerts →
            </Link>
          </GlassPanel>
        </div>
      </section>

      {/* Bottom 3-Panel Row matching Image 3 */}
      <section className="ww-dash-bottom">
        {/* Quick Access */}
        <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ fontSize: '1.02rem', fontWeight: 700 }}>Quick Access</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
            <Link to="/vehicle/profile" className="ww-glass-tile ww-quick-tile">
              <Car size={20} color="#28589a" />
              <span>My Vehicle</span>
            </Link>
            <Link to="/history" className="ww-glass-tile ww-quick-tile">
              <History size={20} color="#28589a" />
              <span>Journey History</span>
            </Link>
            <Link to="/emergency" className="ww-glass-tile ww-quick-tile">
              <ShieldAlert size={20} color="#28589a" />
              <span>Emergency Assistance</span>
            </Link>
            <Link to="/winterwatch/map" className="ww-glass-tile ww-quick-tile">
              <MapPin size={20} color="#28589a" />
              <span>Community Map</span>
            </Link>
          </div>
        </GlassPanel>

        {/* Travel Tips */}
        <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Lightbulb size={18} color="#28589a" />
              Travel Tips
            </h2>
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % STATIC_TRAVEL_TIPS.length)}
              className="ww-btn ww-btn--ghost ww-btn--sm"
            >
              Next Tip →
            </button>
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
            {STATIC_TRAVEL_TIPS[tipIndex].title}
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.5 }}>
            {STATIC_TRAVEL_TIPS[tipIndex].text}
          </p>
        </GlassPanel>

        {/* Atmospheric Brand Card */}
        <div
          className="ww-glass-panel"
          style={{
            padding: '22px',
            backgroundImage: `linear-gradient(125deg, rgba(48, 76, 128, 0.56) 0%, rgba(141, 185, 240, 0.32) 100%), url("${bannerBg}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            minHeight: 148,
          }}
        >
          <span style={{ fontSize: '0.78rem', opacity: 0.9, fontWeight: 600 }}>
            WinterWay Safety Platform
          </span>
          <h3 style={{ fontSize: '1.22rem', fontWeight: 700, marginTop: 4, lineHeight: 1.25 }}>
            Together for a
            <br />
            Safer Winter Journey
          </h3>
        </div>
      </section>

      <style>{`
        .ww-dash-hero {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(280px, 390px);
        }
        .ww-dash-actions {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .ww-dash-action-card {
          padding: 16px 18px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ww-dash-action-icon {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: rgba(141, 185, 240, 0.28);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .ww-dash-middle {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(260px, 0.9fr);
          gap: 18px;
        }
        .ww-dash-bottom {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(240px, 0.85fr);
          gap: 18px;
        }
        .ww-quick-tile {
          padding: 14px 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 8px;
          font-size: 0.78rem;
          font-weight: 600;
        }
        @media (max-width: 1240px) {
          .ww-dash-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .ww-dash-middle,
          .ww-dash-bottom {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 900px) {
          .ww-dash-hero {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 720px) {
          .ww-dash-actions {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
