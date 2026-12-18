import React from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { DataStatus } from '../../types/winterway';
import { DataStateView } from './DataStates';

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  status: DataStatus;
  emptyTitle?: string;
  emptyDescription?: string;
  unavailableTitle?: string;
  unavailableDescription?: string;
  sortKey?: string;
  sortDirection?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  onRetry?: () => void;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  status,
  emptyTitle,
  emptyDescription,
  unavailableTitle,
  unavailableDescription,
  sortKey,
  sortDirection,
  onSort,
  page = 1,
  pageSize = 10,
  totalCount,
  onPageChange,
  onRetry,
}: DataTableProps<T>) {
  const effectiveTotal = totalCount ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          borderRadius: 'var(--ww-radius-md)',
          border: '1px solid rgba(255, 255, 255, 0.55)',
          background: 'rgba(233, 232, 248, 0.36)',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: '720px',
            textAlign: 'left',
          }}
        >
          <thead>
            <tr
              style={{
                background: 'rgba(141, 185, 240, 0.22)',
                borderBottom: '1px solid rgba(255, 255, 255, 0.6)',
              }}
            >
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    style={{
                      padding: '13px 16px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--ww-ink-secondary)',
                      textAlign: col.align ?? 'left',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {col.sortable && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          color: 'inherit',
                          font: 'inherit',
                          textTransform: 'inherit',
                          letterSpacing: 'inherit',
                        }}
                      >
                        {col.header}
                        {isSorted &&
                          (sortDirection === 'asc' ? (
                            <ArrowUp size={13} />
                          ) : (
                            <ArrowDown size={13} />
                          ))}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {status === 'available' &&
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.35)',
                    transition: 'background var(--ww-transition-fast)',
                  }}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      style={{
                        padding: '14px 16px',
                        fontSize: '0.9rem',
                        color: 'var(--ww-ink-primary)',
                        textAlign: col.align ?? 'left',
                      }}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>

        {status !== 'available' && (
          <div style={{ padding: '16px' }}>
            <DataStateView
              status={status}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
              unavailableTitle={unavailableTitle}
              unavailableDescription={unavailableDescription}
              onRetry={onRetry}
            />
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.84rem',
          color: 'var(--ww-ink-secondary)',
        }}
      >
        <span>
          Showing {status === 'available' ? rows.length : 0} of {effectiveTotal} records
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            disabled={page <= 1}
            onClick={() => onPageChange?.(page - 1)}
          >
            <ChevronLeft size={15} />
            Previous
          </button>
          <span style={{ fontWeight: 600, padding: '0 6px' }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange?.(page + 1)}
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
