import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CloudFog,
  FileImage,
  Info,
  MapPin,
  Radio,
  RefreshCw,
  Snowflake,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { MapViewport } from '../components/common/MapViewport';
import { DataStateView } from '../components/common/DataStates';
import { FormField } from '../components/common/FormField';
import { SearchBar } from '../components/common/SearchBar';
import { Modal } from '../components/common/Modal';
import { useWinterWay } from '../context/WinterWayContext';
import { DataStatus, LocalHazardDraft } from '../types/winterway';

const HAZARD_CATEGORIES: LocalHazardDraft['category'][] = [
  'Dense Fog',
  'Black Ice',
  'Heavy Snowfall',
  'Road Closure',
  'Low Visibility',
  'Landslide / Debris',
];

/* -------------------------------------------------------------------------- */
/* 1. Community Hazard Map                                                    */
/* -------------------------------------------------------------------------- */
export const CommunityHazardMapPage: React.FC = () => {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'Dense Fog',
    'Black Ice',
    'Heavy Snowfall',
    'Road Closure',
  ]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Community Hazard Map"
        subtitle="Filterable spatial overview of verified winter road hazard reports submitted by drivers."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'WinterWatch' },
          { label: 'Community Hazard Map' },
        ]}
        actions={
          <Link to="/winterwatch/report" className="ww-btn ww-btn--peach ww-btn--sm">
            + Report a Hazard
          </Link>
        }
      />

      {/* Category Filter Strip */}
      <GlassPanel padding="14px 18px" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: '0.88rem', marginRight: 4 }}>
          Marker Categories:
        </span>
        {HAZARD_CATEGORIES.map((cat) => {
          const active = selectedCategories.includes(cat);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCategory(cat)}
              className={`ww-btn ww-btn--sm ${active ? 'ww-btn--primary' : 'ww-btn--secondary'}`}
            >
              {cat}
            </button>
          );
        })}
      </GlassPanel>

      <div className="ww-wwatch-split">
        <MapViewport
          title="WinterWatch Community Map"
          subtitle={`Active category filters: ${selectedCategories.length} selected`}
          providerNotice="No community geospatial hazard feed or map tile provider is connected. Verified hazard markers and clustering will render here once WinterWatch backend APIs are integrated."
          height={520}
          layers={[
            { id: 'fog-markers', label: 'Fog Hazard Pins' },
            { id: 'ice-markers', label: 'Black Ice Pins' },
            { id: 'closure-markers', label: 'Road Closures' },
          ]}
        />

        {/* Hazard Details Panel */}
        <GlassPanel padding="22px" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={18} color="#28589a" />
            Hazard Details Panel
          </h2>
          <DataStateView
            status="unavailable"
            compact
            unavailableTitle="No verified hazard reports are currently available"
            unavailableDescription="Select a verified marker on the map once live WinterWatch feeds are connected to inspect location, severity, timestamp, and media."
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 6 }}>
            <Link to="/winterwatch/recent" className="ww-btn ww-btn--secondary ww-btn--sm">
              Browse Recent Hazard Reports
            </Link>
            <Link to="/winterwatch/my-reports" className="ww-btn ww-btn--ghost ww-btn--sm">
              View My Submitted Reports
            </Link>
          </div>
        </GlassPanel>
      </div>

      <style>{`
        .ww-wwatch-split {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(290px, 370px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1120px) {
          .ww-wwatch-split {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Report a Hazard                                                         */
/* -------------------------------------------------------------------------- */
export const ReportHazardPage: React.FC = () => {
  const { addHazardDraft } = useWinterWay();

  const [category, setCategory] = useState<LocalHazardDraft['category'] | ''>('');
  const [location, setLocation] = useState('');
  const [severity, setSeverity] = useState<LocalHazardDraft['severity'] | ''>('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>();
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState<string | undefined>();
  const [attachmentType, setAttachmentType] = useState<'image' | 'video' | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (attachmentPreviewUrl && attachmentPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(attachmentPreviewUrl);
    }
    const isVideo = file.type.startsWith('video/');
    setAttachmentName(file.name);
    setAttachmentType(isVideo ? 'video' : 'image');

    if (!isVideo && file.size <= 1_500_000) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachmentPreviewUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setAttachmentPreviewUrl(URL.createObjectURL(file));
    }
  };

  const clearAttachment = () => {
    if (attachmentPreviewUrl && attachmentPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(attachmentPreviewUrl);
    }
    setAttachmentName(undefined);
    setAttachmentPreviewUrl(undefined);
    setAttachmentType(undefined);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!category) next.category = 'Please choose a hazard category.';
    if (!location.trim()) next.location = 'Location or highway marker is required.';
    if (!severity) next.severity = 'Please select severity level.';
    if (!description.trim() || description.trim().length < 10) {
      next.description = 'Please enter a brief description (at least 10 characters).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(null);
    if (!validate() || !category || !severity) return;

    addHazardDraft({
      category,
      location: location.trim(),
      severity,
      description: description.trim(),
      attachmentName,
      attachmentPreviewUrl,
      attachmentType,
    });

    setCategory('');
    setLocation('');
    setSeverity('');
    setDescription('');
    setAttachmentName(undefined);
    setAttachmentPreviewUrl(undefined);
    setAttachmentType(undefined);
    setSubmittedNotice(
      'Frontend Validation Passed: This report has been saved locally under "My Submitted Reports" as an unpublished draft. It has NOT been published or shared because backend integration is not connected.'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Report a Hazard"
        subtitle="Prepare a structured winter road hazard report with optional photo or video preview."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'WinterWatch', to: '/winterwatch/map' },
          { label: 'Report a Hazard' },
        ]}
        actions={
          <Link to="/winterwatch/my-reports" className="ww-btn ww-btn--secondary ww-btn--sm">
            View My Reports
          </Link>
        }
      />

      <div className="ww-report-grid">
        <GlassPanel padding="24px">
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <FormField label="Hazard Category" htmlFor="hz-cat" required error={errors.category}>
                <select
                  id="hz-cat"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as LocalHazardDraft['category']);
                    if (errors.category) setErrors((p) => ({ ...p, category: '' }));
                  }}
                  className={`ww-select ${errors.category ? 'ww-select--error' : ''}`}
                >
                  <option value="">Select hazard category</option>
                  {HAZARD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Severity" htmlFor="hz-sev" required error={errors.severity}>
                <select
                  id="hz-sev"
                  value={severity}
                  onChange={(e) => {
                    setSeverity(e.target.value as LocalHazardDraft['severity']);
                    if (errors.severity) setErrors((p) => ({ ...p, severity: '' }));
                  }}
                  className={`ww-select ${errors.severity ? 'ww-select--error' : ''}`}
                >
                  <option value="">Select severity</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Severe">Severe</option>
                </select>
              </FormField>
            </div>

            <FormField label="Location" htmlFor="hz-loc" required error={errors.location}>
              <input
                id="hz-loc"
                type="text"
                placeholder="Highway, mile marker, pass, or nearest landmark"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (errors.location) setErrors((p) => ({ ...p, location: '' }));
                }}
                className={`ww-input ${errors.location ? 'ww-input--error' : ''}`}
              />
            </FormField>

            <FormField label="Description" htmlFor="hz-desc" required error={errors.description}>
              <textarea
                id="hz-desc"
                rows={4}
                placeholder="Describe visibility, surface traction, lane obstructions, or conditions observed..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((p) => ({ ...p, description: '' }));
                }}
                className={`ww-textarea ${errors.description ? 'ww-textarea--error' : ''}`}
              />
            </FormField>

            {/* Photo / Video Upload Preview */}
            <FormField
              label="Photo / Video Attachment (Frontend Preview)"
              htmlFor="hz-file"
              hint="Files stay strictly in your browser session preview and are not uploaded."
            >
              <div
                style={{
                  border: '1px dashed rgba(94, 149, 221, 0.55)',
                  borderRadius: '16px',
                  padding: '18px',
                  background: 'rgba(255, 255, 255, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <label
                    htmlFor="hz-file"
                    className="ww-btn ww-btn--secondary ww-btn--sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={15} />
                    <span>Select Photo or Video</span>
                  </label>
                  <input
                    id="hz-file"
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                  {attachmentName && (
                    <button
                      type="button"
                      onClick={clearAttachment}
                      className="ww-btn ww-btn--ghost ww-btn--sm"
                      style={{ color: '#9c3a28' }}
                    >
                      Remove Media
                    </button>
                  )}
                </div>

                {attachmentPreviewUrl ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                      <FileImage size={16} color="#28589a" />
                      <span>{attachmentName}</span>
                    </div>
                    {attachmentType === 'video' ? (
                      <video
                        src={attachmentPreviewUrl}
                        controls
                        style={{ maxHeight: 240, borderRadius: '12px', width: '100%' }}
                      />
                    ) : (
                      <img
                        src={attachmentPreviewUrl}
                        alt="Selected hazard preview"
                        style={{
                          maxHeight: 240,
                          width: '100%',
                          objectFit: 'cover',
                          borderRadius: '12px',
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--ww-ink-muted)' }}>
                    No file selected yet. Supports image and video previews.
                  </span>
                )}
              </div>
            </FormField>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="submit" className="ww-btn ww-btn--primary">
                Submit Hazard Report
              </button>
            </div>

            {submittedNotice && (
              <div
                role="status"
                style={{
                  padding: '12px 14px',
                  borderRadius: '14px',
                  background: 'rgba(245, 182, 158, 0.36)',
                  border: '1px solid rgba(255, 255, 255, 0.78)',
                  fontSize: '0.84rem',
                  lineHeight: 1.5,
                  display: 'flex',
                  gap: '8px',
                }}
              >
                <Info size={17} color="#8c442b" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{submittedNotice}</span>
              </div>
            )}
          </form>
        </GlassPanel>

        <GlassPanel variant="peach" padding="22px" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ fontSize: '1.06rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="#8c442b" />
            Reporting Notice
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.55 }}>
            In this frontend-only build, submitted hazard reports are validated and
            stored locally as drafts for UI verification. They are not broadcast to
            other travelers until backend submission and moderation APIs are connected.
          </p>
          <p style={{ fontSize: '0.86rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.55 }}>
            If you face an immediate roadside emergency, use the Emergency Assistance
            section or local emergency services directly.
          </p>
          <Link to="/emergency" className="ww-btn ww-btn--secondary ww-btn--sm" style={{ alignSelf: 'flex-start' }}>
            Emergency Assistance →
          </Link>
        </GlassPanel>
      </div>

      <style>{`
        .ww-report-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(270px, 360px);
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ww-report-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Recent Hazard Reports                                                   */
/* -------------------------------------------------------------------------- */
export const RecentHazardReportsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [hazardType, setHazardType] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [status, setStatus] = useState<DataStatus>('unavailable');

  const refresh = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('unavailable'), 550);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="Recent Hazard Reports"
        subtitle="Verified community hazard reports filtered by hazard type, location, date, and severity."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'WinterWatch', to: '/winterwatch/map' },
          { label: 'Recent Hazard Reports' },
        ]}
        actions={
          <button type="button" onClick={refresh} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Refresh Feed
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
          placeholder="Search by location, highway, or report keyword..."
          style={{ maxWidth: 360 }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <select
            aria-label="Hazard Type Filter"
            value={hazardType}
            onChange={(e) => setHazardType(e.target.value)}
            className="ww-select"
            style={{ width: 'auto', minWidth: 165, padding: '9px 12px' }}
          >
            <option value="All">All Hazard Types</option>
            {HAZARD_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Severity Filter"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="ww-select"
            style={{ width: 'auto', minWidth: 145, padding: '9px 12px' }}
          >
            <option value="All">All Severities</option>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
            <option value="Severe">Severe</option>
          </select>

          {(search || hazardType !== 'All' || severity !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setHazardType('All');
                setSeverity('All');
              }}
              className="ww-btn ww-btn--ghost ww-btn--sm"
            >
              Reset Filters
            </button>
          )}
        </div>
      </GlassPanel>

      <GlassPanel padding="28px">
        <DataStateView
          status={status}
          loadingLabel="Fetching verified community hazard reports..."
          unavailableTitle="No verified hazard reports are currently available"
          unavailableDescription={`The live community feed requires WinterWatch backend integration (active filters: Type=${hazardType}, Severity=${severity}${search ? `, Query="${search}"` : ''}). No fabricated incidents are displayed.`}
          onRetry={refresh}
        />
      </GlassPanel>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. My Submitted Reports                                                    */
/* -------------------------------------------------------------------------- */
export const MySubmittedReportsPage: React.FC = () => {
  const { hazardDrafts, removeHazardDraft } = useWinterWay();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedReport, setSelectedReport] = useState<LocalHazardDraft | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hazardDrafts.filter((item) => {
      const catMatch = categoryFilter === 'All' || item.category === categoryFilter;
      const searchMatch =
        !q ||
        item.location.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [hazardDrafts, search, categoryFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="My Submitted Reports"
        subtitle="Track your locally drafted hazard submissions and inspect attachment previews."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'WinterWatch', to: '/winterwatch/map' },
          { label: 'My Submitted Reports' },
        ]}
        actions={
          <Link to="/winterwatch/report" className="ww-btn ww-btn--primary ww-btn--sm">
            + New Hazard Report
          </Link>
        }
      />

      <GlassPanel
        padding="16px 20px"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search your submitted reports..."
          style={{ maxWidth: 360 }}
        />

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="ww-select"
          style={{ width: 'auto', minWidth: 185, padding: '9px 12px' }}
        >
          <option value="All">All Categories</option>
          {HAZARD_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </GlassPanel>

      {filtered.length === 0 ? (
        <GlassPanel padding="28px">
          <DataStateView
            status="empty"
            emptyTitle="No submitted reports found"
            emptyDescription={
              hazardDrafts.length === 0
                ? 'You have not created any hazard report drafts yet. Use "Report a Hazard" to prepare a submission.'
                : 'No submitted drafts match your current search or category filter.'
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
          {filtered.map((rep) => (
            <GlassPanel
              key={rep.id}
              padding="20px"
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="ww-badge ww-badge--blue">
                  {rep.category === 'Dense Fog' ? <CloudFog size={13} /> : <Snowflake size={13} />}
                  {rep.category}
                </span>
                <span className="ww-badge ww-badge--peach">{rep.severity}</span>
              </div>

              <div style={{ fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color="#28589a" />
                {rep.location}
              </div>

              <p style={{ fontSize: '0.86rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.5 }}>
                {rep.description}
              </p>

              <span className="ww-badge ww-badge--neutral" style={{ alignSelf: 'flex-start' }}>
                {rep.status}
              </span>

              <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setSelectedReport(rep)}
                  className="ww-btn ww-btn--secondary ww-btn--sm"
                >
                  View Details
                </button>
                <button
                  type="button"
                  onClick={() => removeHazardDraft(rep.id)}
                  className="ww-btn ww-btn--ghost ww-btn--sm"
                  style={{ color: '#9c3a28' }}
                >
                  <Trash2 size={14} />
                  Delete Draft
                </button>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport ? `${selectedReport.category} — ${selectedReport.location}` : ''}
        subtitle={selectedReport?.status}
        footer={
          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            onClick={() => setSelectedReport(null)}
          >
            Close
          </button>
        }
      >
        {selectedReport && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem' }}>
            <div><strong>Severity:</strong> {selectedReport.severity}</div>
            <div><strong>Created:</strong> {selectedReport.createdAt}</div>
            <div><strong>Description:</strong> {selectedReport.description}</div>
            {selectedReport.attachmentName && (
              <div><strong>Attachment:</strong> {selectedReport.attachmentName}</div>
            )}
            {selectedReport.attachmentPreviewUrl &&
              (selectedReport.attachmentType === 'video' ? (
                <video
                  src={selectedReport.attachmentPreviewUrl}
                  controls
                  style={{ maxHeight: 220, borderRadius: '12px', width: '100%' }}
                />
              ) : (
                <img
                  src={selectedReport.attachmentPreviewUrl}
                  alt="Hazard attachment preview"
                  style={{
                    maxHeight: 220,
                    width: '100%',
                    objectFit: 'cover',
                    borderRadius: '12px',
                  }}
                />
              ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
