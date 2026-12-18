import React, { useState } from 'react';
import {
  Building2,
  Hospital,
  LocateFixed,
  Navigation,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { MapViewport } from '../components/common/MapViewport';
import { DataStateView } from '../components/common/DataStates';
import { SearchBar } from '../components/common/SearchBar';
import { DataStatus } from '../types/winterway';

export const EmergencyPage: React.FC = () => {
  const [locationQuery, setLocationQuery] = useState('');
  const [activeFacilityTab, setActiveFacilityTab] = useState<
    'all' | 'hospitals' | 'emergency' | 'assistance'
  >('all');
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const checkEmergencyFeed = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Emergency Assistance"
        subtitle="Location-ready workspace for nearby hospitals, emergency services, and winter roadside assistance centres."
        badge="Safety Critical"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Emergency Assistance' },
        ]}
        actions={
          <button type="button" onClick={checkEmergencyFeed} className="ww-btn ww-btn--peach ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Check Verified Directory
          </button>
        }
      />

      {/* Explicit Data-Integrity Banner */}
      <GlassPanel variant="peach" padding="16px 20px">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <ShieldAlert size={20} color="#8c442b" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
            <strong>Verified Data Policy:</strong> WinterWay does not display
            unverified or placeholder hospital locations, emergency telephone numbers, or
            service availability. If you are experiencing an immediate emergency, contact
            your local official emergency dispatch directly.
          </div>
        </div>
      </GlassPanel>

      {/* Location & Facility Category Toolbar */}
      <GlassPanel
        padding="16px 20px"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 300px', maxWidth: 460 }}>
          <SearchBar
            value={locationQuery}
            onChange={setLocationQuery}
            placeholder="Enter city, highway, or coordinates for future lookup..."
          />
          <button
            type="button"
            onClick={checkEmergencyFeed}
            className="ww-btn ww-btn--secondary ww-btn--sm"
          >
            <LocateFixed size={15} />
            Locate
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {[
            { id: 'all', label: 'All Services' },
            { id: 'hospitals', label: 'Nearby Hospitals' },
            { id: 'emergency', label: 'Emergency Services' },
            { id: 'assistance', label: 'Assistance Centres' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFacilityTab(tab.id as typeof activeFacilityTab)}
              className={`ww-btn ww-btn--sm ${
                activeFacilityTab === tab.id ? 'ww-btn--primary' : 'ww-btn--secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </GlassPanel>

      {/* Split Map + Emergency Directory Slots */}
      <div className="ww-emerg-grid">
        <MapViewport
          title="Emergency Navigation & Facility Map"
          subtitle="Prepared for verified location services and turn-by-turn emergency routing"
          providerNotice="Location-based hospital lookup, emergency dispatch routing, and assistance-centre pins will populate here once mapping and verified emergency directory APIs are integrated."
          height={490}
          layers={[
            { id: 'hospitals', label: 'Verified Hospitals' },
            { id: 'dispatch', label: 'Emergency Services' },
            { id: 'tow-centres', label: 'Roadside Assistance Centres' },
          ]}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {(activeFacilityTab === 'all' || activeFacilityTab === 'hospitals') && (
            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={sectionTitleStyle}>
                <Hospital size={18} color="#28589a" />
                Nearby Hospitals
              </h2>
              <DataStateView
                status={status}
                compact
                unavailableTitle="Hospital directory unavailable"
                unavailableDescription="Verified nearby hospital locations, distances, and emergency room status require location and healthcare directory integration."
              />
            </GlassPanel>
          )}

          {(activeFacilityTab === 'all' || activeFacilityTab === 'emergency') && (
            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={sectionTitleStyle}>
                <PhoneOff size={18} color="#8c442b" />
                Emergency Services &amp; Contacts
              </h2>
              <DataStateView
                status={status}
                compact
                unavailableTitle="Regional emergency contacts unavailable"
                unavailableDescription="Verified local emergency dispatch numbers and highway patrol contacts will display once regional location services are connected."
              />
            </GlassPanel>
          )}

          {(activeFacilityTab === 'all' || activeFacilityTab === 'assistance') && (
            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={sectionTitleStyle}>
                <Wrench size={18} color="#28589a" />
                Winter Assistance Centres
              </h2>
              <DataStateView
                status={status}
                compact
                unavailableTitle="Assistance centres unavailable"
                unavailableDescription="Verified towing, winter shelter, and vehicle recovery centres require external service integration."
              />
            </GlassPanel>
          )}

          <GlassPanel variant="blue" padding="18px 20px" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Navigation size={16} color="#28589a" />
              Emergency Navigation Interface
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
              One-tap emergency routing activates once a verified facility and mapping
              provider are available.
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" disabled className="ww-btn ww-btn--secondary ww-btn--sm">
                <Building2 size={14} />
                Route to Nearest Verified Facility (Pending API)
              </button>
            </div>
          </GlassPanel>
        </div>
      </div>

      <style>{`
        .ww-emerg-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(300px, 410px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1120px) {
          .ww-emerg-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '1.02rem',
  fontWeight: 700,
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
};
