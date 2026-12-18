import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { FormField } from '../components/common/FormField';
import { DataStateView } from '../components/common/DataStates';
import { useWinterWay } from '../context/WinterWayContext';
import { ChecklistItem, VehicleProfileData } from '../types/winterway';

/* -------------------------------------------------------------------------- */
/* 1. Vehicle Profile                                                         */
/* -------------------------------------------------------------------------- */
export const VehicleProfilePage: React.FC = () => {
  const { vehicle, updateVehicle, hasConfiguredVehicle } = useWinterWay();
  const [editing, setEditing] = useState(!hasConfiguredVehicle);
  const [draft, setDraft] = useState<VehicleProfileData>(vehicle);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!draft.manufacturer.trim()) next.manufacturer = 'Manufacturer is required.';
    if (!draft.model.trim()) next.model = 'Model is required.';
    if (!draft.vehicleType) next.vehicleType = 'Please select a vehicle type.';
    if (!draft.fuelType) next.fuelType = 'Please select a fuel type.';
    if (!draft.year.trim()) {
      next.year = 'Model year is required.';
    } else if (!/^(19\d\d|20[0-3]\d)$/.test(draft.year.trim())) {
      next.year = 'Enter a valid 4-digit year (e.g., 2022).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    if (!validate()) return;
    updateVehicle(draft);
    setEditing(false);
    setSavedMsg('Vehicle details saved locally in frontend state (backend sync pending).');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Vehicle Profile"
        subtitle="Manage your vehicle specifications used across Journey Planner and Winter Readiness checks."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Vehicle' },
          { label: 'Vehicle Profile' },
        ]}
        actions={
          !editing && (
            <button
              type="button"
              onClick={() => {
                setDraft(vehicle);
                setEditing(true);
                setSavedMsg(null);
              }}
              className="ww-btn ww-btn--primary ww-btn--sm"
            >
              <Edit3 size={15} />
              Edit Vehicle Details
            </button>
          )
        }
      />

      {savedMsg && (
        <GlassPanel variant="blue" padding="14px 18px" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem', fontWeight: 600 }}>
            <CheckCircle2 size={18} color="#28589a" />
            <span>{savedMsg}</span>
          </div>
        </GlassPanel>
      )}

      <div className="ww-vehicle-grid">
        {/* Profile Overview / Form */}
        <GlassPanel padding="24px">
          {!editing ? (
            hasConfiguredVehicle ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={vehicleIconStyle}>
                    <Car size={24} color="#28589a" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                      {vehicle.year} {vehicle.manufacturer} {vehicle.model}
                    </h2>
                    <span className="ww-badge ww-badge--blue">{vehicle.vehicleType}</span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px',
                  }}
                >
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Manufacturer</div>
                    <div style={specValueStyle}>{vehicle.manufacturer}</div>
                  </div>
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Model</div>
                    <div style={specValueStyle}>{vehicle.model}</div>
                  </div>
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Vehicle Type</div>
                    <div style={specValueStyle}>{vehicle.vehicleType}</div>
                  </div>
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Fuel Type</div>
                    <div style={specValueStyle}>{vehicle.fuelType}</div>
                  </div>
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Year</div>
                    <div style={specValueStyle}>{vehicle.year}</div>
                  </div>
                  <div className="ww-glass-tile" style={{ padding: '14px' }}>
                    <div style={specLabelStyle}>Tyre Setup</div>
                    <div style={specValueStyle}>{vehicle.tyreType || 'Not specified'}</div>
                  </div>
                </div>
              </div>
            ) : (
              <DataStateView
                status="empty"
                emptyTitle="No vehicle profile saved yet"
                emptyDescription="Add your vehicle manufacturer, model, type, fuel type, and safety hardware to prepare winter suitability checks."
              />
            )
          ) : (
            <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Edit Vehicle Details</h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
                <FormField label="Manufacturer" htmlFor="vp-make" required error={errors.manufacturer}>
                  <input
                    id="vp-make"
                    type="text"
                    placeholder="e.g., Subaru, Toyota, Volvo"
                    value={draft.manufacturer}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, manufacturer: e.target.value }));
                      if (errors.manufacturer) setErrors((p) => ({ ...p, manufacturer: '' }));
                    }}
                    className={`ww-input ${errors.manufacturer ? 'ww-input--error' : ''}`}
                  />
                </FormField>

                <FormField label="Model" htmlFor="vp-model" required error={errors.model}>
                  <input
                    id="vp-model"
                    type="text"
                    placeholder="e.g., Outback, RAV4"
                    value={draft.model}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, model: e.target.value }));
                      if (errors.model) setErrors((p) => ({ ...p, model: '' }));
                    }}
                    className={`ww-input ${errors.model ? 'ww-input--error' : ''}`}
                  />
                </FormField>

                <FormField label="Vehicle Type" htmlFor="vp-type" required error={errors.vehicleType}>
                  <select
                    id="vp-type"
                    value={draft.vehicleType}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, vehicleType: e.target.value }));
                      if (errors.vehicleType) setErrors((p) => ({ ...p, vehicleType: '' }));
                    }}
                    className={`ww-select ${errors.vehicleType ? 'ww-select--error' : ''}`}
                  >
                    <option value="">Select vehicle type</option>
                    <option value="Sedan">Sedan</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="SUV / Crossover">SUV / Crossover</option>
                    <option value="Pickup / 4x4">Pickup / 4x4</option>
                    <option value="Van / MPV">Van / MPV</option>
                  </select>
                </FormField>

                <FormField label="Fuel Type" htmlFor="vp-fuel" required error={errors.fuelType}>
                  <select
                    id="vp-fuel"
                    value={draft.fuelType}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, fuelType: e.target.value }));
                      if (errors.fuelType) setErrors((p) => ({ ...p, fuelType: '' }));
                    }}
                    className={`ww-select ${errors.fuelType ? 'ww-select--error' : ''}`}
                  >
                    <option value="">Select fuel type</option>
                    <option value="Petrol / Gasoline">Petrol / Gasoline</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Electric (EV)">Electric (EV)</option>
                  </select>
                </FormField>

                <FormField label="Year" htmlFor="vp-year" required error={errors.year}>
                  <input
                    id="vp-year"
                    type="text"
                    placeholder="e.g., 2022"
                    value={draft.year}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, year: e.target.value }));
                      if (errors.year) setErrors((p) => ({ ...p, year: '' }));
                    }}
                    className={`ww-input ${errors.year ? 'ww-input--error' : ''}`}
                  />
                </FormField>

                <FormField label="Tyre Specification" htmlFor="vp-tyre">
                  <select
                    id="vp-tyre"
                    value={draft.tyreType}
                    onChange={(e) => setDraft((p) => ({ ...p, tyreType: e.target.value }))}
                    className="ww-select"
                  >
                    <option value="">Select tyre type</option>
                    <option value="Winter / Snow Tyres (3PMSF)">Winter / Snow Tyres (3PMSF)</option>
                    <option value="All-Season Tyres">All-Season Tyres</option>
                    <option value="All-Terrain Tyres">All-Terrain Tyres</option>
                    <option value="Summer Tyres">Summer Tyres</option>
                  </select>
                </FormField>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', paddingTop: 4 }}>
                <label style={checkboxLabelStyle}>
                  <input
                    type="checkbox"
                    checked={draft.hasABS}
                    onChange={(e) => setDraft((p) => ({ ...p, hasABS: e.target.checked }))}
                  />
                  ABS Equipped
                </label>
                <label style={checkboxLabelStyle}>
                  <input
                    type="checkbox"
                    checked={draft.hasTractionControl}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, hasTractionControl: e.target.checked }))
                    }
                  />
                  Traction Control (ESC/TCS)
                </label>
                <label style={checkboxLabelStyle}>
                  <input
                    type="checkbox"
                    checked={draft.hasFourWheelDrive}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, hasFourWheelDrive: e.target.checked }))
                    }
                  />
                  Four-Wheel / All-Wheel Drive (4WD/AWD)
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 4 }}>
                <button type="submit" className="ww-btn ww-btn--primary">
                  Save Vehicle Profile
                </button>
                {hasConfiguredVehicle && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(vehicle);
                      setEditing(false);
                      setErrors({});
                    }}
                    className="ww-btn ww-btn--secondary"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </GlassPanel>

        {/* Quick Links Side Panel */}
        <GlassPanel variant="blue" padding="22px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} color="#28589a" />
            Winter Vehicle Modules
          </h3>
          <p style={{ fontSize: '0.86rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.5 }}>
            Your saved vehicle specifications inform compatibility checks and pre-trip
            winter readiness.
          </p>
          <Link to="/vehicle/compatibility" className="ww-btn ww-btn--secondary ww-btn--sm">
            Review Compatibility →
          </Link>
          <Link to="/vehicle/checklist" className="ww-btn ww-btn--primary ww-btn--sm">
            Open Readiness Checklist →
          </Link>
        </GlassPanel>
      </div>

      <style>{`
        .ww-vehicle-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(260px, 340px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ww-vehicle-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Vehicle Compatibility                                                   */
/* -------------------------------------------------------------------------- */
export const VehicleCompatibilityPage: React.FC = () => {
  const { vehicle, hasConfiguredVehicle } = useWinterWay();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Vehicle Compatibility"
        subtitle="Inspect tyre specifications, braking assistance, traction control, and drivetrain readiness for winter corridors."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Vehicle', to: '/vehicle/profile' },
          { label: 'Vehicle Compatibility' },
        ]}
        actions={
          <Link to="/vehicle/profile" className="ww-btn ww-btn--primary ww-btn--sm">
            Update Vehicle Specs
          </Link>
        }
      />

      {!hasConfiguredVehicle ? (
        <GlassPanel padding="28px">
          <DataStateView
            status="empty"
            emptyTitle="Vehicle profile not configured"
            emptyDescription="Complete your Vehicle Profile (manufacturer, model, tyre type, ABS, traction control, and 4WD/AWD) to inspect compatibility readiness."
          />
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
            <Link to="/vehicle/profile" className="ww-btn ww-btn--primary ww-btn--sm">
              Configure Vehicle Profile →
            </Link>
          </div>
        </GlassPanel>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '16px',
            }}
          >
            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="ww-badge ww-badge--blue" style={{ alignSelf: 'flex-start' }}>
                Tyre Compatibility
              </span>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {vehicle.tyreType || 'Not specified'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
                {vehicle.tyreType
                  ? 'Recorded in local vehicle profile. Dynamic snow/ice grip matching awaits live road-temperature data.'
                  : 'Edit your Vehicle Profile to record your fitted tyre specification.'}
              </p>
            </GlassPanel>

            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="ww-badge ww-badge--lavender" style={{ alignSelf: 'flex-start' }}>
                Anti-Lock Braking (ABS)
              </span>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {vehicle.hasABS ? 'Equipped (User Recorded)' : 'Not Marked as Equipped'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
                Helps maintain steering control during hard braking on slippery winter surfaces.
              </p>
            </GlassPanel>

            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="ww-badge ww-badge--lavender" style={{ alignSelf: 'flex-start' }}>
                Traction Control
              </span>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {vehicle.hasTractionControl ? 'Equipped (User Recorded)' : 'Not Marked as Equipped'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
                Limits wheel spin during acceleration on packed snow, slush, or wet frost.
              </p>
            </GlassPanel>

            <GlassPanel padding="20px" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="ww-badge ww-badge--peach" style={{ alignSelf: 'flex-start' }}>
                Four-Wheel Drive
              </span>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {vehicle.hasFourWheelDrive ? '4WD / AWD Equipped' : '2WD / Standard Drivetrain'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.45 }}>
                Improves forward traction on steep or snow-covered gradients; winter tyres remain essential for braking.
              </p>
            </GlassPanel>
          </div>

          <GlassPanel padding="24px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={22} color="#28589a" />
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>
                Winter Suitability Assessment
              </h2>
            </div>
            <DataStateView
              status="unavailable"
              compact
              unavailableTitle="Live condition-based suitability score is unavailable"
              unavailableDescription={`Your specifications for ${vehicle.year} ${vehicle.manufacturer} ${vehicle.model} are saved locally. Automated route-specific suitability scoring requires live weather, gradient, and road-surface telemetry integration.`}
            />
          </GlassPanel>
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Winter Readiness Checklist                                              */
/* -------------------------------------------------------------------------- */
export const WinterChecklistPage: React.FC = () => {
  const { checklist, toggleChecklistItem, resetChecklist } = useWinterWay();
  const [categoryFilter, setCategoryFilter] = useState<'All' | ChecklistItem['category']>('All');

  const completedCount = checklist.filter((i) => i.checked).length;
  const percent = Math.round((completedCount / checklist.length) * 100);

  const visibleItems = useMemo(() => {
    if (categoryFilter === 'All') return checklist;
    return checklist.filter((i) => i.category === categoryFilter);
  }, [checklist, categoryFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Winter Readiness Checklist"
        subtitle="Interactive pre-departure inspection covering tyres, brakes, emergency kit, fuel reserve, and visibility equipment."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Vehicle', to: '/vehicle/profile' },
          { label: 'Winter Readiness Checklist' },
        ]}
        actions={
          <button type="button" onClick={resetChecklist} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RotateCcw size={14} />
            Reset Checklist
          </button>
        }
      />

      {/* Progress & Filter Header */}
      <GlassPanel padding="20px 24px" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ClipboardCheck size={20} color="#28589a" />
            <span style={{ fontWeight: 700, fontSize: '1.02rem' }}>
              Preparation Progress: {completedCount} of {checklist.length} items checked ({percent}%)
            </span>
          </div>
          <span className={`ww-badge ${percent === 100 ? 'ww-badge--blue' : 'ww-badge--peach'}`}>
            {percent === 100 ? 'Inspection Complete' : 'Pre-Trip Check In Progress'}
          </span>
        </div>

        <div
          style={{
            height: 10,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.65)',
            border: '1px solid rgba(255,255,255,0.85)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: '100%',
              background: 'var(--ww-gradient-primary)',
              transition: 'width 240ms ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {(['All', 'Tyres', 'Brakes', 'Visibility', 'Fuel', 'Emergency Kit'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`ww-btn ww-btn--sm ${
                  categoryFilter === cat ? 'ww-btn--primary' : 'ww-btn--secondary'
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
      </GlassPanel>

      {/* Checklist Items */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '14px',
        }}
      >
        {visibleItems.map((item) => (
          <label
            key={item.id}
            className="ww-glass-panel"
            style={{
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '14px',
              cursor: 'pointer',
              background: item.checked
                ? 'rgba(141, 185, 240, 0.28)'
                : 'var(--ww-glass-bg)',
              transition: 'background var(--ww-transition-fast)',
            }}
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => toggleChecklistItem(item.id)}
              style={{ width: 19, height: 19, marginTop: 2, accentColor: '#28589a' }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: '0.96rem',
                    textDecoration: item.checked ? 'line-through' : 'none',
                    opacity: item.checked ? 0.78 : 1,
                  }}
                >
                  {item.label}
                </span>
                <span className="ww-badge ww-badge--lavender">{item.category}</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--ww-ink-secondary)', marginTop: 6, lineHeight: 1.45 }}>
                {item.description}
              </p>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
};

const vehicleIconStyle: React.CSSProperties = {
  width: 50,
  height: 50,
  borderRadius: '16px',
  background: 'rgba(141, 185, 240, 0.3)',
  display: 'grid',
  placeItems: 'center',
};

const specLabelStyle: React.CSSProperties = {
  fontSize: '0.76rem',
  fontWeight: 600,
  color: 'var(--ww-ink-muted)',
};

const specValueStyle: React.CSSProperties = {
  fontSize: '0.96rem',
  fontWeight: 700,
  marginTop: 4,
};

const checkboxLabelStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  fontSize: '0.88rem',
  fontWeight: 600,
  cursor: 'pointer',
};
