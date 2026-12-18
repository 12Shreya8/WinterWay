import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Car,
  Clock,
  CloudFog,
  Compass,
  Eye,
  GitBranch,
  MapPin,
  Navigation,
  Route,
  ShieldAlert,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { FormField } from '../components/common/FormField';
import { MapViewport } from '../components/common/MapViewport';
import { DataStateView } from '../components/common/DataStates';
import { SearchBar } from '../components/common/SearchBar';
import { Modal } from '../components/common/Modal';
import { useWinterWay } from '../context/WinterWayContext';
import { DataStatus, LocalSavedJourneyDraft } from '../types/winterway';

/* -------------------------------------------------------------------------- */
/* 1. Plan a Journey                                                          */
/* -------------------------------------------------------------------------- */
export const PlanJourneyPage: React.FC = () => {
  const navigate = useNavigate();
  const { vehicle, hasConfiguredVehicle, addSavedJourneyDraft } = useWinterWay();

  const configuredLabel = hasConfiguredVehicle
    ? `${vehicle.year ? vehicle.year + ' ' : ''}${vehicle.manufacturer} ${vehicle.model}`.trim()
    : '';

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(
    configuredLabel || 'Unconfigured Vehicle Profile'
  );
  const [departureWindow, setDepartureWindow] = useState('Immediate Departure');
  const [modePreference, setModePreference] = useState<
    'Balanced' | 'Lowest Fog Risk' | 'Lowest Snow Risk'
  >('Balanced');
  const [errors, setErrors] = useState<{ origin?: string; destination?: string }>({});
  const [planStatus, setPlanStatus] = useState<'idle' | 'loading' | 'provider-missing'>('idle');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const validate = () => {
    const next: { origin?: string; destination?: string } = {};
    if (!origin.trim()) next.origin = 'Starting location is required.';
    if (!destination.trim()) next.destination = 'Destination is required.';
    if (
      origin.trim() &&
      destination.trim() &&
      origin.trim().toLowerCase() === destination.trim().toLowerCase()
    ) {
      next.destination = 'Destination must differ from starting location.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedFeedback(null);
    if (!validate()) return;
    setPlanStatus('loading');
    window.setTimeout(() => {
      setPlanStatus('provider-missing');
    }, 550);
  };

  const handleSaveLocalDraft = () => {
    if (!validate()) return;
    addSavedJourneyDraft({
      origin: origin.trim(),
      destination: destination.trim(),
      vehicleLabel: selectedVehicle,
      departureWindow,
      modePreference,
    });
    setSavedFeedback('Journey parameters saved locally in Saved Journeys (route metrics pending mapping API).');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Plan a Journey"
        subtitle="Specify your corridor, vehicle selection, and winter risk preference to prepare route analysis."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Journey Planner' },
          { label: 'Plan a Journey' },
        ]}
        actions={
          <Link to="/journey-planner/map" className="ww-btn ww-btn--secondary ww-btn--sm">
            Open Route Map
          </Link>
        }
      />

      <div className="ww-split-grid">
        <GlassPanel padding="24px">
          <form onSubmit={handlePlan} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: 2 }}>
              <Navigation size={20} color="#28589a" />
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Journey Parameters</h2>
            </div>

            <FormField label="Starting Location" htmlFor="jp-origin" required error={errors.origin}>
              <input
                id="jp-origin"
                type="text"
                placeholder="Enter starting city, highway, or address"
                value={origin}
                onChange={(e) => {
                  setOrigin(e.target.value);
                  if (errors.origin) setErrors((p) => ({ ...p, origin: undefined }));
                }}
                className={`ww-input ${errors.origin ? 'ww-input--error' : ''}`}
              />
            </FormField>

            <FormField label="Destination" htmlFor="jp-dest" required error={errors.destination}>
              <input
                id="jp-dest"
                type="text"
                placeholder="Enter destination city, pass, or address"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  if (errors.destination) setErrors((p) => ({ ...p, destination: undefined }));
                }}
                className={`ww-input ${errors.destination ? 'ww-input--error' : ''}`}
              />
            </FormField>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
              <FormField label="Vehicle Selection" htmlFor="jp-vehicle">
                <select
                  id="jp-vehicle"
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                  className="ww-select"
                >
                  {configuredLabel && <option value={configuredLabel}>{configuredLabel} (My Vehicle)</option>}
                  <option value="Unconfigured Vehicle Profile">Unconfigured Vehicle Profile</option>
                  <option value="Passenger Sedan (Standard)">Passenger Sedan (Standard)</option>
                  <option value="SUV / Crossover (AWD)">SUV / Crossover (AWD)</option>
                  <option value="4x4 Utility Vehicle">4x4 Utility Vehicle</option>
                </select>
              </FormField>

              <FormField label="Departure Window" htmlFor="jp-departure">
                <select
                  id="jp-departure"
                  value={departureWindow}
                  onChange={(e) => setDepartureWindow(e.target.value)}
                  className="ww-select"
                >
                  <option value="Immediate Departure">Immediate Departure</option>
                  <option value="Within 2 Hours">Within 2 Hours</option>
                  <option value="Tomorrow Morning">Tomorrow Morning</option>
                  <option value="Custom Schedule (Future)">Custom Schedule (Future)</option>
                </select>
              </FormField>
            </div>

            <FormField label="Winter Routing Priority">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {(['Balanced', 'Lowest Fog Risk', 'Lowest Snow Risk'] as const).map((pref) => {
                  const active = modePreference === pref;
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setModePreference(pref)}
                      className={`ww-btn ww-btn--sm ${active ? 'ww-btn--primary' : 'ww-btn--secondary'}`}
                    >
                      {pref}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}>
              <button type="submit" className="ww-btn ww-btn--primary">
                <Compass size={17} />
                <span>Plan Journey</span>
              </button>
              <button type="button" onClick={handleSaveLocalDraft} className="ww-btn ww-btn--secondary">
                <Bookmark size={16} />
                <span>Save Journey Draft</span>
              </button>
              <Link to="/vehicle/profile" className="ww-btn ww-btn--ghost">
                <Car size={16} />
                <span>{hasConfiguredVehicle ? 'Update Vehicle' : 'Configure Vehicle'}</span>
              </Link>
            </div>

            {savedFeedback && (
              <div
                role="status"
                style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: 'rgba(141, 185, 240, 0.28)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                {savedFeedback}
              </div>
            )}
          </form>
        </GlassPanel>

        <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Route Assessment Readiness</h2>
          {planStatus === 'idle' && (
            <DataStateView
              status="empty"
              emptyTitle="Enter an origin and destination to begin"
              emptyDescription="Once submitted, WinterWay prepares the route map, alternative corridor comparison, and winter weather risk slots. Live distance and duration require a routing API."
            />
          )}
          {planStatus === 'loading' && (
            <DataStateView status="loading" loadingLabel="Checking routing & weather providers..." />
          )}
          {planStatus === 'provider-missing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <DataStateView
                status="unavailable"
                unavailableTitle="Routing & live weather providers are not connected"
                unavailableDescription={`Your inputs (${origin} → ${destination}) passed frontend validation. Real route geometry, distances, travel times, and segment risk scores cannot be calculated until a mapping and weather backend is integrated.`}
              />
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ww-btn ww-btn--primary ww-btn--sm"
                  onClick={() =>
                    navigate('/journey-planner/map', {
                      state: { origin, destination, vehicle: selectedVehicle, modePreference },
                    })
                  }
                >
                  Open in Route Map Workspace <ArrowRight size={15} />
                </button>
                <Link to="/journey-planner/alternatives" className="ww-btn ww-btn--secondary ww-btn--sm">
                  View Alternative Routes Layout
                </Link>
              </div>
            </div>
          )}
        </GlassPanel>
      </div>

      <style>{`
        .ww-split-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ww-split-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Route Map & Risk Assessment                                             */
/* -------------------------------------------------------------------------- */
export const RouteMapPage: React.FC = () => {
  const location = useLocation();
  const { savedJourneyDrafts } = useWinterWay();
  const routeState = (location.state as {
    origin?: string;
    destination?: string;
    vehicle?: string;
    modePreference?: string;
  } | null) ?? {};

  const [selectedDraftId, setSelectedDraftId] = useState<string>('');
  const activeDraft = savedJourneyDrafts.find((d) => d.id === selectedDraftId);

  const effectiveOrigin = activeDraft?.origin ?? routeState.origin;
  const effectiveDestination = activeDraft?.destination ?? routeState.destination;

  const [activeLayers, setActiveLayers] = useState(['fog', 'snow', 'hazards']);
  const toggleLayer = (id: string) =>
    setActiveLayers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Route Map & Risk Assessment"
        subtitle="Full-width spatial workspace prepared for live route visualisation, weather overlays, and corridor risk telemetry."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Journey Planner', to: '/journey-planner/plan' },
          { label: 'Route Map & Risk Assessment' },
        ]}
        actions={
          <Link to="/journey-planner/plan" className="ww-btn ww-btn--primary ww-btn--sm">
            Edit Journey Inputs
          </Link>
        }
      />

      <div className="ww-map-split">
        <MapViewport
          title="Route Visualisation Canvas"
          subtitle="Prepared for Leaflet, Mapbox GL, or Google Maps integration"
          providerNotice="No mapping or routing provider is connected. Once integrated, route polylines, fog zones, snow accumulation corridors, and risk segments will render directly in this viewport."
          height={540}
          activeLayers={activeLayers}
          onToggleLayer={toggleLayer}
          originLabel={effectiveOrigin}
          destinationLabel={effectiveDestination}
        />

        {/* Route Information & Condition Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Route size={18} color="#28589a" />
              Route Information
            </h2>
            {savedJourneyDrafts.length > 0 && (
              <FormField label="Load Saved Journey Draft" htmlFor="rm-draft-select">
                <select
                  id="rm-draft-select"
                  value={selectedDraftId}
                  onChange={(e) => setSelectedDraftId(e.target.value)}
                  className="ww-select"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                >
                  <option value="">Current route parameters</option>
                  {savedJourneyDrafts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.origin} → {d.destination}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <div style={metricRowStyle}>
              <span>Origin</span>
              <strong>{effectiveOrigin || 'Not selected'}</strong>
            </div>
            <div style={metricRowStyle}>
              <span>Destination</span>
              <strong>{effectiveDestination || 'Not selected'}</strong>
            </div>
            <div style={metricRowStyle}>
              <span>Estimated Distance</span>
              <span className="ww-badge ww-badge--neutral">Unavailable (API pending)</span>
            </div>
            <div style={metricRowStyle}>
              <span>Estimated Duration</span>
              <span className="ww-badge ww-badge--neutral">Unavailable (API pending)</span>
            </div>
          </GlassPanel>

          <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 style={{ fontSize: '1.06rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#8c442b" />
              Corridor Risk &amp; Conditions
            </h2>
            <div className="ww-glass-tile" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                <CloudFog size={16} color="#28589a" /> Weather Risk
              </span>
              <span className="ww-badge ww-badge--neutral">Unavailable</span>
            </div>
            <div className="ww-glass-tile" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                <Snowflake size={16} color="#28589a" /> Road Conditions
              </span>
              <span className="ww-badge ww-badge--neutral">Unavailable</span>
            </div>
            <div className="ww-glass-tile" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                <Eye size={16} color="#28589a" /> Visibility
              </span>
              <span className="ww-badge ww-badge--neutral">Unavailable</span>
            </div>
          </GlassPanel>
        </div>
      </div>

      <style>{`
        .ww-map-split {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(300px, 380px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1120px) {
          .ww-map-split {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Alternative Routes                                                      */
/* -------------------------------------------------------------------------- */
export const AlternativeRoutesPage: React.FC = () => {
  const [selectedStrategy, setSelectedStrategy] = useState<'all' | 'fog' | 'snow' | 'fastest'>('all');
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const recheck = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Alternative Routes"
        subtitle="Compare corridor distance, estimated duration, and winter hazard exposure once a routing engine is integrated."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Journey Planner', to: '/journey-planner/plan' },
          { label: 'Alternative Routes' },
        ]}
        actions={
          <Link to="/journey-planner/plan" className="ww-btn ww-btn--primary ww-btn--sm">
            New Route Query
          </Link>
        }
      />

      {/* Comparison Strategy Filter Tabs */}
      <GlassPanel padding="16px 20px" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <GitBranch size={18} color="#28589a" />
          <span style={{ fontWeight: 700, fontSize: '0.92rem', marginRight: 6 }}>
            Comparison Focus:
          </span>
          {[
            { id: 'all', label: 'All Corridors' },
            { id: 'fog', label: 'Lowest Fog Exposure' },
            { id: 'snow', label: 'Lowest Snow / Ice Risk' },
            { id: 'fastest', label: 'Shortest Duration' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStrategy(tab.id as typeof selectedStrategy)}
              className={`ww-btn ww-btn--sm ${
                selectedStrategy === tab.id ? 'ww-btn--primary' : 'ww-btn--secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={recheck} className="ww-btn ww-btn--ghost ww-btn--sm">
          Refresh Route Comparison
        </button>
      </GlassPanel>

      {/* Route Slot Layout (3 Comparison Columns ready for real route candidates) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '18px',
        }}
      >
        {['Primary Recommended Corridor', 'Alternative Corridor A', 'Alternative Corridor B'].map(
          (title) => (
            <GlassPanel
              key={title}
              padding="22px"
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>{title}</h3>
                <span className="ww-badge ww-badge--neutral">Pending API</span>
              </div>

              <div style={metricRowStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color="#28589a" /> Distance
                </span>
                <span>Unavailable</span>
              </div>
              <div style={metricRowStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={15} color="#28589a" /> Est. Duration
                </span>
                <span>Unavailable</span>
              </div>
              <div style={metricRowStyle}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldAlert size={15} color="#8c442b" /> Risk Rating
                </span>
                <span>Unavailable</span>
              </div>

              <button type="button" disabled className="ww-btn ww-btn--secondary ww-btn--sm" style={{ marginTop: 6 }}>
                Select Route (Requires Routing API)
              </button>
            </GlassPanel>
          )
        )}
      </div>

      <GlassPanel padding="24px">
        <DataStateView
          status={status}
          loadingLabel="Checking route comparison provider..."
          unavailableTitle="Alternative route calculation is currently unavailable"
          unavailableDescription="Real distance, travel duration, and corridor risk comparisons require a connected routing and weather API. No simulated routes are displayed."
          onRetry={recheck}
        />
      </GlassPanel>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Saved Journeys                                                          */
/* -------------------------------------------------------------------------- */
export const SavedJourneysPage: React.FC = () => {
  const { savedJourneyDrafts, removeSavedJourneyDraft } = useWinterWay();
  const [search, setSearch] = useState('');
  const [preferenceFilter, setPreferenceFilter] = useState('All');
  const [selectedJourney, setSelectedJourney] = useState<LocalSavedJourneyDraft | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedJourneyDrafts.filter((item) => {
      const matchesPref =
        preferenceFilter === 'All' || item.modePreference === preferenceFilter;
      const matchesSearch =
        !q ||
        item.origin.toLowerCase().includes(q) ||
        item.destination.toLowerCase().includes(q) ||
        item.vehicleLabel.toLowerCase().includes(q);
      return matchesPref && matchesSearch;
    });
  }, [savedJourneyDrafts, search, preferenceFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Saved Journeys"
        subtitle="Manage locally saved journey drafts. Cloud-synced routes will populate once backend storage is connected."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Journey Planner', to: '/journey-planner/plan' },
          { label: 'Saved Journeys' },
        ]}
        actions={
          <Link to="/journey-planner/plan" className="ww-btn ww-btn--primary ww-btn--sm">
            + Plan New Journey
          </Link>
        }
      />

      {/* Search & Filter Toolbar */}
      <GlassPanel
        padding="16px 20px"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search saved origins, destinations, or vehicles..."
          style={{ maxWidth: 420 }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <label htmlFor="sj-filter" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            Priority Filter:
          </label>
          <select
            id="sj-filter"
            value={preferenceFilter}
            onChange={(e) => setPreferenceFilter(e.target.value)}
            className="ww-select"
            style={{ width: 'auto', minWidth: 180, padding: '8px 12px' }}
          >
            <option value="All">All Priorities</option>
            <option value="Balanced">Balanced</option>
            <option value="Lowest Fog Risk">Lowest Fog Risk</option>
            <option value="Lowest Snow Risk">Lowest Snow Risk</option>
          </select>
        </div>
      </GlassPanel>

      {filtered.length === 0 ? (
        <GlassPanel padding="28px">
          <DataStateView
            status="empty"
            emptyTitle="No saved journeys found"
            emptyDescription={
              savedJourneyDrafts.length === 0
                ? 'You have not saved any journey drafts yet. Create one from Plan a Journey to view or manage it here.'
                : 'No saved journey drafts match your current search or filter.'
            }
          />
        </GlassPanel>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '16px',
          }}
        >
          {filtered.map((item) => (
            <GlassPanel
              key={item.id}
              padding="20px"
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <span className="ww-badge ww-badge--blue">{item.modePreference}</span>
                  <h3 style={{ fontSize: '1.04rem', fontWeight: 700, marginTop: 8 }}>
                    {item.origin} → {item.destination}
                  </h3>
                </div>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span><strong>Vehicle:</strong> {item.vehicleLabel}</span>
                <span><strong>Departure:</strong> {item.departureWindow}</span>
                <span><strong>Saved:</strong> {item.createdAt}</span>
                <span className="ww-badge ww-badge--neutral" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                  {item.status}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setSelectedJourney(item)}
                  className="ww-btn ww-btn--secondary ww-btn--sm"
                >
                  View Journey
                </button>
                <button
                  type="button"
                  onClick={() => removeSavedJourneyDraft(item.id)}
                  className="ww-btn ww-btn--ghost ww-btn--sm"
                  style={{ color: '#9c3a28' }}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedJourney)}
        onClose={() => setSelectedJourney(null)}
        title={selectedJourney ? `${selectedJourney.origin} → ${selectedJourney.destination}` : ''}
        subtitle="Saved Frontend Journey Draft"
        footer={
          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            onClick={() => setSelectedJourney(null)}
          >
            Close
          </button>
        }
      >
        {selectedJourney && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
            <div><strong>Vehicle:</strong> {selectedJourney.vehicleLabel}</div>
            <div><strong>Departure Window:</strong> {selectedJourney.departureWindow}</div>
            <div><strong>Routing Priority:</strong> {selectedJourney.modePreference}</div>
            <div><strong>Distance &amp; Duration:</strong> Unavailable (mapping provider not connected)</div>
            <div><strong>Saved At:</strong> {selectedJourney.createdAt}</div>
          </div>
        )}
      </Modal>
    </div>
  );
};

const metricRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '10px',
  padding: '10px 12px',
  borderRadius: '12px',
  background: 'rgba(255, 255, 255, 0.45)',
  fontSize: '0.86rem',
};
