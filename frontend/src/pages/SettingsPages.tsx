import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  ShieldCheck,
  Snowflake,
  User,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { FormField } from '../components/common/FormField';
import { Switch } from '../components/common/Switch';
import { useWinterWay } from '../context/WinterWayContext';

/* -------------------------------------------------------------------------- */
/* 1. My Account                                                              */
/* -------------------------------------------------------------------------- */
export const MyAccountPage: React.FC = () => {
  const { profile, hasConfiguredVehicle, vehicle } = useWinterWay();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="My Account"
        subtitle="Overview of your WinterWay account details, preview session state, and linked preferences."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Settings & Profile' },
          { label: 'My Account' },
        ]}
        actions={
          <Link to="/settings/profile" className="ww-btn ww-btn--primary ww-btn--sm">
            Edit Profile
          </Link>
        }
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '18px',
        }}
      >
        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <User size={20} color="#28589a" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Account Information</h2>
          </div>
          <div style={infoRowStyle}>
            <span>Display Name</span>
            <strong>{profile.fullName}</strong>
          </div>
          <div style={infoRowStyle}>
            <span>Email Address</span>
            <strong>{profile.email || 'Not signed in (Frontend Preview)'}</strong>
          </div>
          <div style={infoRowStyle}>
            <span>Default Location</span>
            <strong>{profile.locationLabel}</strong>
          </div>
          <div style={infoRowStyle}>
            <span>Unit System</span>
            <strong>{profile.preferredUnitSystem === 'metric' ? 'Metric (°C, km/h)' : 'Imperial (°F, mph)'}</strong>
          </div>
        </GlassPanel>

        <GlassPanel variant="blue" padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={20} color="#28589a" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Session &amp; Integration Status</h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.55 }}>
            Authentication and cloud account persistence are not yet connected. Changes
            made to your profile, vehicle, and notification preferences are stored locally
            in your browser session.
          </p>
          <div style={infoRowStyle}>
            <span>Configured Vehicle</span>
            <strong>
              {hasConfiguredVehicle
                ? `${vehicle.year} ${vehicle.manufacturer} ${vehicle.model}`
                : 'Not configured'}
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <Link to="/settings/notifications" className="ww-btn ww-btn--secondary ww-btn--sm">
              Notification Preferences
            </Link>
            <Link to="/signin" className="ww-btn ww-btn--ghost ww-btn--sm">
              Go to Sign In
            </Link>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Edit Profile                                                            */
/* -------------------------------------------------------------------------- */
export const EditProfilePage: React.FC = () => {
  const { profile, updateProfile } = useWinterWay();
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [locationLabel, setLocationLabel] = useState(
    profile.locationLabel === 'No location selected' ? '' : profile.locationLabel
  );
  const [phone, setPhone] = useState(profile.phone);
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>(profile.preferredUnitSystem);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Display name must be at least 2 characters.';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);
    if (!validate()) return;
    updateProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      locationLabel: locationLabel.trim() || 'No location selected',
      phone: phone.trim(),
      preferredUnitSystem: unitSystem,
    });
    setSavedNotice('Profile updated locally for this frontend session.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Edit Profile"
        subtitle="Update your display name, default travel region, and preferred measurement units."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Settings & Profile', to: '/settings/account' },
          { label: 'Edit Profile' },
        ]}
      />

      <GlassPanel padding="24px" style={{ maxWidth: 820 }}>
        <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            <FormField label="Full Name" htmlFor="ep-name" required error={errors.fullName}>
              <input
                id="ep-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`ww-input ${errors.fullName ? 'ww-input--error' : ''}`}
              />
            </FormField>

            <FormField label="Email Address" htmlFor="ep-email" error={errors.email}>
              <input
                id="ep-email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`ww-input ${errors.email ? 'ww-input--error' : ''}`}
              />
            </FormField>

            <FormField label="Primary Region / Location" htmlFor="ep-loc">
              <input
                id="ep-loc"
                type="text"
                placeholder="City or mountain corridor"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="ww-input"
              />
            </FormField>

            <FormField label="Contact Number (Optional)" htmlFor="ep-phone">
              <input
                id="ep-phone"
                type="tel"
                placeholder="Optional emergency contact reference"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="ww-input"
              />
            </FormField>
          </div>

          <FormField label="Measurement Units" htmlFor="ep-units">
            <select
              id="ep-units"
              value={unitSystem}
              onChange={(e) => setUnitSystem(e.target.value as 'metric' | 'imperial')}
              className="ww-select"
              style={{ maxWidth: 320 }}
            >
              <option value="metric">Metric (°C, km, km/h)</option>
              <option value="imperial">Imperial (°F, mi, mph)</option>
            </select>
          </FormField>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 4 }}>
            <button type="submit" className="ww-btn ww-btn--primary">
              Save Profile Changes
            </button>
            <Link to="/settings/account" className="ww-btn ww-btn--secondary">
              Back to My Account
            </Link>
          </div>

          {savedNotice && (
            <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600, color: '#1f4e8c' }}>
              <CheckCircle2 size={17} />
              <span>{savedNotice}</span>
            </div>
          )}
        </form>
      </GlassPanel>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Notification Preferences                                                */
/* -------------------------------------------------------------------------- */
export const NotificationPreferencesPage: React.FC = () => {
  const { notifications, updateNotifications, snowfallEnabled, setSnowfallEnabled } =
    useWinterWay();
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleItems: {
    key: keyof Pick<
      typeof notifications,
      'fogAlerts' | 'snowWarnings' | 'routeRiskUpdates' | 'communityHazards' | 'vehicleReminders'
    >;
    title: string;
    description: string;
  }[] = [
    {
      key: 'fogAlerts',
      title: 'Fog Visibility Alerts',
      description: 'Notify when visibility drops below safe thresholds along monitored corridors.',
    },
    {
      key: 'snowWarnings',
      title: 'Snow & Ice Advisories',
      description: 'Receive warnings for active snowfall, freezing rain, or black-ice risk.',
    },
    {
      key: 'routeRiskUpdates',
      title: 'Route Risk Changes',
      description: 'Alert when conditions change on a saved or planned journey corridor.',
    },
    {
      key: 'communityHazards',
      title: 'WinterWatch Community Hazards',
      description: 'Highlight newly verified road hazards reported nearby.',
    },
    {
      key: 'vehicleReminders',
      title: 'Vehicle Winter Readiness Reminders',
      description: 'Periodic reminders to review tyre tread, fluid levels, and emergency kits.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Notification Preferences"
        subtitle="Configure alert categories, quiet hours, and visual ambient effects."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Settings & Profile', to: '/settings/account' },
          { label: 'Notification Preferences' },
        ]}
      />

      <div className="ww-notif-grid">
        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={19} color="#28589a" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Alert Categories</h2>
          </div>

          {toggleItems.map((item) => (
            <div
              key={item.key}
              className="ww-glass-tile"
              style={{
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', marginTop: 3 }}>
                  {item.description}
                </div>
              </div>
              <Switch
                label={item.title}
                checked={notifications[item.key]}
                onChange={(val) => {
                  updateNotifications({ [item.key]: val });
                  setSavedNotice(true);
                }}
              />
            </div>
          ))}
        </GlassPanel>

        <GlassPanel variant="blue" padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Delivery &amp; Interface</h2>

          <FormField label="Preferred Alert Channel (Backend Ready)" htmlFor="np-channel">
            <select
              id="np-channel"
              value={notifications.deliveryChannel}
              onChange={(e) => {
                updateNotifications({
                  deliveryChannel: e.target.value as typeof notifications.deliveryChannel,
                });
                setSavedNotice(true);
              }}
              className="ww-select"
            >
              <option value="in-app">In-App Alerts Only</option>
              <option value="email-future">Email Notifications (Requires Backend)</option>
              <option value="push-future">Web Push Notifications (Requires Backend)</option>
            </select>
          </FormField>

          <div
            className="ww-glass-tile"
            style={{ padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Quiet Hours</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-secondary)' }}>
                Silence non-critical advisories overnight
              </div>
            </div>
            <Switch
              label="Quiet Hours"
              checked={notifications.quietHoursEnabled}
              onChange={(val) => {
                updateNotifications({ quietHoursEnabled: val });
                setSavedNotice(true);
              }}
            />
          </div>

          {notifications.quietHoursEnabled && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <FormField label="Start" htmlFor="qh-start">
                <input
                  id="qh-start"
                  type="time"
                  value={notifications.quietHoursStart}
                  onChange={(e) => updateNotifications({ quietHoursStart: e.target.value })}
                  className="ww-input"
                />
              </FormField>
              <FormField label="End" htmlFor="qh-end">
                <input
                  id="qh-end"
                  type="time"
                  value={notifications.quietHoursEnd}
                  onChange={(e) => updateNotifications({ quietHoursEnd: e.target.value })}
                  className="ww-input"
                />
              </FormField>
            </div>
          )}

          <div
            className="ww-glass-tile"
            style={{ padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Ambient Snowfall Effect</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-secondary)' }}>
                Subtle animated background particles
              </div>
            </div>
            <Switch
              label="Ambient Snowfall Effect"
              checked={snowfallEnabled}
              onChange={(val) => {
                setSnowfallEnabled(val);
                setSavedNotice(true);
              }}
            />
          </div>

          {savedNotice && (
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1f4e8c' }}>
              Preferences updated locally in browser storage.
            </div>
          )}
        </GlassPanel>
      </div>

      <style>{`
        .ww-notif-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(270px, 380px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ww-notif-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Help & Support                                                          */
/* -------------------------------------------------------------------------- */
const FAQS = [
  {
    q: 'Why do weather, map, and hazard panels show "Unavailable"?',
    a: 'WinterWay is currently in its complete Frontend UI/UX phase without backend API connections. Rather than displaying fabricated temperatures, routes, or emergency numbers, data-dependent components explicitly show unavailable or empty states until real services are connected.',
  },
  {
    q: 'Can I configure my Vehicle Profile and Winter Readiness Checklist now?',
    a: 'Yes. Your Vehicle Profile, Winter Readiness Checklist, profile display preferences, and local journey or hazard drafts work interactively in your browser session.',
  },
  {
    q: 'Are hazard reports submitted in WinterWatch published publicly?',
    a: 'No. Submitting a hazard report validates your form and saves an unpublished local draft under "My Submitted Reports" with media preview support. Public sharing requires backend moderation and storage integration.',
  },
  {
    q: 'How will Journey Planner work once mapping is integrated?',
    a: 'Route Map & Risk Assessment and Alternative Routes will query a real routing engine and meteorological feed to display live distances, estimated travel times, fog/snow segments, and safer corridor comparisons.',
  },
];

export const HelpSupportPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setSentNotice(null);
    if (!topic.trim() || !message.trim()) {
      setError('Please enter both a subject and a message.');
      return;
    }
    setError(null);
    setTopic('');
    setMessage('');
    setSentNotice(
      'Frontend Validation Passed: Support ticket submission requires backend ticketing integration and was not sent.'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Help & Support"
        subtitle="Frequently asked questions, data transparency notes, and support inquiry form."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Settings & Profile', to: '/settings/account' },
          { label: 'Help & Support' },
        ]}
      />

      <div className="ww-help-grid">
        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ fontSize: '1.12rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <HelpCircle size={19} color="#28589a" />
            Frequently Asked Questions
          </h2>

          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="ww-glass-tile"
                style={{ overflow: 'hidden' }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    border: 'none',
                    background: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    color: 'var(--ww-ink-primary)',
                  }}
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                </button>
                {isOpen && (
                  <div
                    style={{
                      padding: '0 16px 15px',
                      fontSize: '0.86rem',
                      color: 'var(--ww-ink-secondary)',
                      lineHeight: 1.55,
                    }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </GlassPanel>

        <GlassPanel padding="24px">
          <form onSubmit={handleInquiry} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Contact Support</h2>
            <FormField label="Subject" htmlFor="hs-topic" required>
              <input
                id="hs-topic"
                type="text"
                placeholder="Describe your question or issue"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="ww-input"
              />
            </FormField>
            <FormField label="Details" htmlFor="hs-msg" required>
              <textarea
                id="hs-msg"
                rows={4}
                placeholder="Share steps or context..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="ww-textarea"
              />
            </FormField>
            {error && (
              <span role="alert" style={{ fontSize: '0.8rem', color: '#b53f2c', fontWeight: 600 }}>
                {error}
              </span>
            )}
            <button type="submit" className="ww-btn ww-btn--primary">
              Validate Support Request
            </button>
            {sentNotice && (
              <div
                role="status"
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'rgba(141, 185, 240, 0.28)',
                  fontSize: '0.83rem',
                  lineHeight: 1.45,
                }}
              >
                {sentNotice}
              </div>
            )}
          </form>
        </GlassPanel>
      </div>

      <style>{`
        .ww-help-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.3fr) minmax(280px, 400px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ww-help-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. About WinterWay                                                         */
/* -------------------------------------------------------------------------- */
export const AboutWinterWayPage: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="About WinterWay"
        subtitle="Intelligent Winter Travel and Safety Assistant — architecture, purpose, and core safety capabilities."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Settings & Profile', to: '/settings/account' },
          { label: 'About WinterWay' },
        ]}
      />

      <GlassPanel padding="28px" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '16px',
              background: 'var(--ww-gradient-primary)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Snowflake size={24} color="#1A2942" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.28rem', fontWeight: 800 }}>
              WinterWay — Travel Smart. Stay Safe.
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--ww-ink-secondary)' }}>
              Frontend Architecture Release (Ready for Backend &amp; API Integration)
            </p>
          </div>
        </div>

        <p style={{ fontSize: '0.94rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.65 }}>
          WinterWay is designed to help drivers understand winter weather conditions,
          assess corridor risks before departing, verify vehicle readiness, and stay
          connected to community hazard reporting and emergency navigation. Every data
          surface separates live external telemetry from local user state so travelers
          never mistake placeholders for verified measurements.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '14px',
          }}
        >
          {[
            {
              title: 'Winter Intelligence',
              desc: 'Dedicated Fog Mode, Snow Mode, Combined Risk Assessment, Live Weather Dashboard, and Weather Alerts.',
            },
            {
              title: 'Journey Planner',
              desc: 'Corridor input workflows, full-width spatial route map workspace, alternative comparison, and saved drafts.',
            },
            {
              title: 'My Vehicle & Readiness',
              desc: 'Vehicle specifications, tyre/ABS/traction/4WD compatibility overview, and interactive readiness checklist.',
            },
            {
              title: 'WinterWatch & Emergency',
              desc: 'Community hazard mapping, validated reporting with media preview, history logs, and emergency readiness.',
            },
          ].map((mod) => (
            <div key={mod.title} className="ww-glass-tile" style={{ padding: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                <Info size={16} color="#28589a" />
                {mod.title}
              </div>
              <p style={{ fontSize: '0.83rem', color: 'var(--ww-ink-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                {mod.desc}
              </p>
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
};

const infoRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  padding: '10px 12px',
  borderRadius: '12px',
  background: 'rgba(255,255,255,0.48)',
  fontSize: '0.88rem',
};
