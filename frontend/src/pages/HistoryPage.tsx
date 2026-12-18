import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { GlassPanel } from '../components/common/GlassPanel';
import { SearchBar } from '../components/common/SearchBar';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { DataStatus } from '../types/winterway';

interface HistoryRecord {
  id: string;
  timestamp: string;
  origin: string;
  destination: string;
  journeyType: string;
  assessmentCategory: string;
  riskLevel?: string;
}

export const HistoryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    'All' | 'Journey History' | 'Risk Assessment History' | 'Route History' | 'Weather Assessment History'
  >('All');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState('timestamp');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<DataStatus>('empty');

  const records: HistoryRecord[] = [];

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const recheck = () => {
    setStatus('loading');
    window.setTimeout(() => setStatus('empty'), 550);
  };

  const columns: TableColumn<HistoryRecord>[] = [
    {
      key: 'timestamp',
      header: 'Date & Time',
      sortable: true,
      render: (r) => r.timestamp,
    },
    {
      key: 'origin',
      header: 'Starting Location',
      sortable: true,
      render: (r) => r.origin,
    },
    {
      key: 'destination',
      header: 'Destination',
      sortable: true,
      render: (r) => r.destination,
    },
    {
      key: 'journeyType',
      header: 'Journey Type',
      render: (r) => r.journeyType,
    },
    {
      key: 'assessmentCategory',
      header: 'Assessment Category',
      render: (r) => r.assessmentCategory,
    },
    {
      key: 'riskLevel',
      header: 'Risk Level',
      render: (r) => r.riskLevel ?? 'Unavailable',
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: () => (
        <button type="button" className="ww-btn ww-btn--secondary ww-btn--sm">
          View Details
        </button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title="History"
        subtitle="Full-width log of journeys, risk assessments, routes, and weather checks."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'History' },
        ]}
        actions={
          <button type="button" onClick={recheck} className="ww-btn ww-btn--secondary ww-btn--sm">
            <RefreshCw size={14} className={status === 'loading' ? 'ww-spin' : ''} />
            Sync History
          </button>
        }
      />

      {/* Category Tabs */}
      <GlassPanel padding="14px 18px" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {(
          [
            'All',
            'Journey History',
            'Risk Assessment History',
            'Route History',
            'Weather Assessment History',
          ] as const
        ).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setActiveTab(tab);
              setPage(1);
            }}
            className={`ww-btn ww-btn--sm ${
              activeTab === tab ? 'ww-btn--primary' : 'ww-btn--secondary'
            }`}
          >
            {tab}
          </button>
        ))}
      </GlassPanel>

      {/* Search & Date Filters */}
      <GlassPanel
        padding="16px 20px"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search starting location, destination, or category..."
          style={{ flex: '1 1 300px', maxWidth: 450 }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            From:{' '}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="ww-input"
              style={{ width: 'auto', padding: '7px 10px', marginLeft: 4 }}
            />
          </label>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            To:{' '}
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="ww-input"
              style={{ width: 'auto', padding: '7px 10px', marginLeft: 4 }}
            />
          </label>
          {(search || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFrom('');
                setDateTo('');
              }}
              className="ww-btn ww-btn--ghost ww-btn--sm"
            >
              Reset Filters
            </button>
          )}
        </div>
      </GlassPanel>

      {/* Full-Width Data Table */}
      <GlassPanel padding="20px">
        <DataTable
          columns={columns}
          rows={records}
          rowKey={(r) => r.id}
          status={status}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
          page={page}
          pageSize={10}
          totalCount={0}
          onPageChange={setPage}
          onRetry={recheck}
          emptyTitle="No journey history available yet"
          emptyDescription={
            activeTab === 'All'
              ? 'No verified journey, route, or weather assessment records exist yet. Historical logs will appear here once backend persistence is connected.'
              : `No ${activeTab.toLowerCase()} records are available yet.`
          }
        />
      </GlassPanel>
    </div>
  );
};
