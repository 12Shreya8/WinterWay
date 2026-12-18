import React, { useState } from 'react';
import {
  AlertTriangle,
  CloudFog,
  CloudOff,
  CloudRain,
  Droplets,
  Eye,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  ThermometerSnowflake,
  Wind,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { DataStateView } from '../components/common/DataStates';
import { RiskIndicator } from '../components/common/RiskIndicator';
import { SearchBar } from '../components/common/SearchBar';
import { useWinterWay } from '../context/WinterWayContext';
import { DataStatus } from '../types/winterway';

/* -------------------------------------------------------------------------- */
/* 1. Fog Mode                                                                */
/* -------------------------------------------------------------------------- */
export const FogModePage: React.FC = () => {
  const { profile } = useWinterWay();
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const checkProvider = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Fog Mode"
        subtitle={`Visibility monitoring, fog-prone corridor advisories, and low-visibility safety guidance (${profile.locationLabel}).`}
        badge="Visibility Intelligence"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Winter Intelligence' },
          { label: 'Fog Mode' },
        ]}
        actions={
          <button type="button" onClick={checkProvider} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Check Fog Telemetry
          </button>
        }
      />

      {/* Top Monitoring Metrics Row */}
      <div className="ww-grid-4">
        {[
          { label: 'Current Visibility', icon: <Eye size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Fog Density Index', icon: <CloudFog size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Dew Point Spread', icon: <Droplets size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Fog Risk Level', icon: <AlertTriangle size={20} color="#8c442b" />, value: 'Unavailable' },
        ].map((metric) => (
          <GlassPanel key={metric.label} padding="18px" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={iconTileStyle}>{metric.icon}</div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)', fontWeight: 600 }}>
                {metric.label}
              </div>
              <div style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: 2 }}>{metric.value}</div>
            </div>
          </GlassPanel>
        ))}
      </div>

      {/* Main Split: Fog Monitoring & Fog-Prone Areas + Safety Recommendations */}
      <div className="ww-intel-split">
        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            Visibility &amp; Fog-Prone Area Monitoring
          </h2>
          <DataStateView
            status={status}
            loadingLabel="Querying visibility sensors and meteorological feed..."
            unavailableTitle="Fog visibility data is currently unavailable"
            unavailableDescription="Live visibility readings, fog-bank boundaries, and regional fog advisories require an external weather provider connection."
            onRetry={checkProvider}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
              marginTop: 4,
            }}
          >
            <div className="ww-glass-tile" style={{ padding: '16px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Fog-Prone Corridors</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                Valley highways, river crossings, and coastal stretches await GIS hazard layer integration.
              </p>
            </div>
            <div className="ww-glass-tile" style={{ padding: '16px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Fog Alerts</div>
              <p style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', marginTop: 4 }}>
                No active fog warnings available while weather alert feed is offline.
              </p>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel variant="blue" padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={19} color="#28589a" />
            Fog Driving Recommendations
          </h2>
          <ul style={guidanceListStyle}>
            <li>Use low-beam headlights and dedicated fog lamps; avoid high beams, which reflect back off water droplets.</li>
            <li>Increase following distance well beyond normal dry-road spacing to allow reaction time.</li>
            <li>Use right-side road edge markings as a guide rather than watching tail lights ahead.</li>
            <li>If visibility drops sharply, exit the roadway safely at a designated rest area and switch on hazard lights.</li>
          </ul>
        </GlassPanel>
      </div>

      <style>{intelGridStyles}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Snow Mode                                                               */
/* -------------------------------------------------------------------------- */
export const SnowModePage: React.FC = () => {
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const checkProvider = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Snow Mode"
        subtitle="Snowfall intensity, freezing temperatures, snow accumulation, and icy road condition assessment."
        badge="Winter Surface Intelligence"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Winter Intelligence' },
          { label: 'Snow Mode' },
        ]}
        actions={
          <button type="button" onClick={checkProvider} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Check Snow Telemetry
          </button>
        }
      />

      <div className="ww-grid-4">
        {[
          { label: 'Snowfall Rate', icon: <Snowflake size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Air / Surface Temp', icon: <ThermometerSnowflake size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Snow Accumulation', icon: <CloudRain size={20} color="#28589a" />, value: 'Unavailable' },
          { label: 'Icy Road Risk', icon: <AlertTriangle size={20} color="#8c442b" />, value: 'Unavailable' },
        ].map((metric) => (
          <GlassPanel key={metric.label} padding="18px" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={iconTileStyle}>{metric.icon}</div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)', fontWeight: 600 }}>
                {metric.label}
              </div>
              <div style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: 2 }}>{metric.value}</div>
            </div>
          </GlassPanel>
        ))}
      </div>

      <div className="ww-intel-split">
        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            Snowfall &amp; Ice Surface Assessment
          </h2>
          <DataStateView
            status={status}
            loadingLabel="Checking winter precipitation and road surface feeds..."
            unavailableTitle="Snowfall and road ice telemetry are currently unavailable"
            unavailableDescription="Real-time snowfall accumulation, road surface freezing probability, and snowplough corridor updates require weather and road-sensor APIs."
            onRetry={checkProvider}
          />
        </GlassPanel>

        <GlassPanel variant="peach" padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Snowflake size={19} color="#8c442b" />
            Winter Driving Recommendations
          </h2>
          <ul style={guidanceListStyle}>
            <li>Accelerate and decelerate smoothly to preserve tyre traction on packed snow or slush.</li>
            <li>Watch bridges, overpasses, and shaded mountain bends where black ice persists longer.</li>
            <li>Allow extra stopping distance—braking distances increase substantially on snow and ice.</li>
            <li>Keep snow chains or traction mats accessible before ascending high-elevation routes.</li>
          </ul>
        </GlassPanel>
      </div>

      <style>{intelGridStyles}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Combined Winter Assessment                                              */
/* -------------------------------------------------------------------------- */
export const CombinedAssessmentPage: React.FC = () => {
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const recheck = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Combined Winter Assessment"
        subtitle="Unified risk synthesis across fog visibility, snowfall, freezing temperatures, and surface conditions."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Winter Intelligence' },
          { label: 'Combined Winter Assessment' },
        ]}
        actions={
          <button type="button" onClick={recheck} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Recalculate Assessment
          </button>
        }
      />

      <GlassPanel padding="26px" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <RiskIndicator
          overallLabel={status === 'loading' ? 'Checking...' : 'Unavailable'}
          title="Multi-Factor Index"
          categories={[
            { label: 'Fog Risk', icon: <CloudFog size={15} color="#28589a" />, statusText: 'Unavailable' },
            { label: 'Snow Risk', icon: <Snowflake size={15} color="#28589a" />, statusText: 'Unavailable' },
            { label: 'Temperature Risk', icon: <ThermometerSnowflake size={15} color="#28589a" />, statusText: 'Unavailable' },
            { label: 'Road Condition Risk', icon: <Gauge size={15} color="#8c442b" />, statusText: 'Unavailable' },
          ]}
          footerNote="Combined scoring will compute automatically when meteorological and road-condition APIs return live readings."
        />

        <DataStateView
          status={status}
          compact
          loadingLabel="Evaluating combined winter risk factors..."
          unavailableTitle="Combined winter risk score cannot be computed yet"
          unavailableDescription="No external weather or road telemetry feeds are connected. No placeholder or estimated risk scores are shown."
        />
      </GlassPanel>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Live Weather Dashboard                                                  */
/* -------------------------------------------------------------------------- */
export const LiveWeatherPage: React.FC = () => {
  const { profile } = useWinterWay();
  const [status, setStatus] = useState<DataStatus>('unavailable');
  const [forecastRange, setForecastRange] = useState<'hourly' | '7day'>('hourly');

  const isImperial = profile.preferredUnitSystem === 'imperial';
  const metricCards = [
    { label: 'Temperature', unit: isImperial ? '°F' : '°C', icon: <ThermometerSnowflake size={22} color="#28589a" /> },
    { label: 'Humidity', unit: '%', icon: <Droplets size={22} color="#28589a" /> },
    { label: 'Wind Speed', unit: isImperial ? 'mph' : 'km/h', icon: <Wind size={22} color="#28589a" /> },
    { label: 'Visibility', unit: isImperial ? 'mi' : 'km', icon: <Eye size={22} color="#28589a" /> },
    { label: 'Precipitation', unit: isImperial ? 'in' : 'mm', icon: <CloudRain size={22} color="#28589a" /> },
  ];

  const refresh = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Live Weather Dashboard"
        subtitle={`Atmospheric telemetry slots for ${profile.locationLabel} (${isImperial ? 'Imperial' : 'Metric'} units). Prepared for real-time meteorological API integration.`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Winter Intelligence' },
          { label: 'Live Weather Dashboard' },
        ]}
        actions={
          <button type="button" onClick={refresh} className="ww-btn ww-btn--primary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Sync Weather Feed
          </button>
        }
      />

      {/* 5 Primary Live Weather Metric Slots */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
        }}
      >
        {metricCards.map((item) => (
          <GlassPanel key={item.label} padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ww-ink-secondary)' }}>
                {item.label}
              </span>
              {item.icon}
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>
              {status === 'loading' ? 'Loading...' : `-- ${item.unit}`}
            </div>
            <span className="ww-badge ww-badge--neutral" style={{ alignSelf: 'flex-start' }}>
              Unavailable
            </span>
          </GlassPanel>
        ))}
      </div>

      {/* Forecast Visualization Container */}
      <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Forecast Visualisation</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)' }}>
              Timeline chart and weather condition matrix ready for API response data.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setForecastRange('hourly')}
              className={`ww-btn ww-btn--sm ${forecastRange === 'hourly' ? 'ww-btn--primary' : 'ww-btn--secondary'}`}
            >
              Hourly Forecast
            </button>
            <button
              type="button"
              onClick={() => setForecastRange('7day')}
              className={`ww-btn ww-btn--sm ${forecastRange === '7day' ? 'ww-btn--primary' : 'ww-btn--secondary'}`}
            >
              7-Day Outlook
            </button>
          </div>
        </div>

        <DataStateView
          status={status}
          loadingLabel={`Fetching ${forecastRange === 'hourly' ? 'hourly' : '7-day'} forecast...`}
          unavailableTitle="Weather data is currently unavailable"
          unavailableDescription="Live temperature curves, precipitation probabilities, and forecast intervals will render here once a weather API provider is connected."
          onRetry={refresh}
        />

        {/* Visual Slot Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px' }}>
          {(forecastRange === 'hourly'
            ? ['+1 hr', '+3 hr', '+6 hr', '+9 hr', '+12 hr', '+15 hr']
            : ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6']
          ).map((slot) => (
            <div
              key={slot}
              className="ww-glass-tile"
              style={{ padding: '14px 10px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{slot}</span>
              <CloudOff size={18} color="#5f708d" />
              <span style={{ fontSize: '0.75rem', color: 'var(--ww-ink-muted)' }}>Unavailable</span>
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Weather Alerts                                                          */
/* -------------------------------------------------------------------------- */
export const WeatherAlertsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const recheck = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Weather Alerts"
        subtitle="Official meteorological advisories filtered by category and severity."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Winter Intelligence' },
          { label: 'Weather Alerts' },
        ]}
        actions={
          <button type="button" onClick={recheck} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Check Active Alerts
          </button>
        }
      />

      <GlassPanel
        padding="16px 20px"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Filter alerts by region or advisory title..."
          style={{ maxWidth: 360 }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <select
            aria-label="Alert Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="ww-select"
            style={{ width: 'auto', minWidth: 160, padding: '9px 12px' }}
          >
            <option value="All">All Categories</option>
            <option value="Fog">Dense Fog</option>
            <option value="Snow">Snowstorm / Blizzard</option>
            <option value="Ice">Black Ice / Freezing Rain</option>
            <option value="Wind">High Wind</option>
          </select>

          <select
            aria-label="Alert Severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="ww-select"
            style={{ width: 'auto', minWidth: 160, padding: '9px 12px' }}
          >
            <option value="All">All Severities</option>
            <option value="Advisory">Advisory</option>
            <option value="Watch">Watch</option>
            <option value="Warning">Warning</option>
            <option value="Emergency">Emergency</option>
          </select>

          {(search || category !== 'All' || severity !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setSeverity('All');
              }}
              className="ww-btn ww-btn--ghost ww-btn--sm"
            >
              Reset Filters
            </button>
          )}
        </div>
      </GlassPanel>

      <GlassPanel padding="26px">
        <DataStateView
          status={status}
          loadingLabel="Checking official weather advisory feeds..."
          unavailableTitle="Live weather alerts are currently unavailable"
          unavailableDescription={`No external weather alert stream is connected yet (active filters: Category=${category}, Severity=${severity}${search ? `, Query="${search}"` : ''}). Once integrated, matching advisories will display here.`}
          onRetry={recheck}
        />
      </GlassPanel>
    </div>
  );
};

const iconTileStyle: React.CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: '14px',
  background: 'rgba(141, 185, 240, 0.28)',
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
};

const guidanceListStyle: React.CSSProperties = {
  margin: 0,
  paddingLeft: '18px',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  fontSize: '0.9rem',
  color: 'var(--ww-ink-secondary)',
  lineHeight: 1.55,
};

const intelGridStyles = `
  .ww-grid-4 {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }
  .ww-intel-split {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.85fr);
    gap: 18px;
    align-items: start;
  }
  @media (max-width: 1120px) {
    .ww-grid-4 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .ww-intel-split {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 600px) {
    .ww-grid-4 {
      grid-template-columns: 1fr;
    }
  }
`;
