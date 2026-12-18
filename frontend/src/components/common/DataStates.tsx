import React from 'react';
import {
  AlertTriangle,
  CloudOff,
  Inbox,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { DataStatus } from '../../types/winterway';

interface StateBoxProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
}

export const LoadingState: React.FC<{
  label?: string;
  compact?: boolean;
}> = ({ label = 'Checking service availability...', compact = false }) => (
  <div
    role="status"
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: compact ? '20px 16px' : '38px 24px',
      gap: '12px',
      color: 'var(--ww-ink-secondary)',
    }}
  >
    <div
      style={{
        width: compact ? 38 : 48,
        height: compact ? 38 : 48,
        borderRadius: '50%',
        background: 'rgba(141, 185, 240, 0.25)',
        border: '1px solid rgba(255, 255, 255, 0.7)',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--ww-powder-blue-deep)',
      }}
    >
      <Loader2 size={compact ? 20 : 24} className="ww-spin" />
    </div>
    <p style={{ fontSize: '0.92rem', fontWeight: 600 }}>{label}</p>
  </div>
);

export const EmptyState: React.FC<StateBoxProps> = ({
  title,
  description,
  icon,
  action,
  compact = false,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: compact ? '22px 16px' : '40px 24px',
      gap: '10px',
    }}
  >
    <div
      style={{
        width: compact ? 42 : 52,
        height: compact ? 42 : 52,
        borderRadius: '16px',
        background: 'rgba(233, 232, 248, 0.72)',
        border: '1px solid rgba(255, 255, 255, 0.8)',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--ww-powder-blue-deep)',
      }}
    >
      {icon ?? <Inbox size={compact ? 20 : 24} />}
    </div>
    <h3 style={{ fontSize: compact ? '0.96rem' : '1.06rem', fontWeight: 700 }}>
      {title}
    </h3>
    <p
      style={{
        fontSize: '0.88rem',
        color: 'var(--ww-ink-secondary)',
        maxWidth: '460px',
        lineHeight: 1.5,
      }}
    >
      {description}
    </p>
    {action && <div style={{ marginTop: '6px' }}>{action}</div>}
  </div>
);

export const DataUnavailableState: React.FC<
  StateBoxProps & { onRetry?: () => void }
> = ({ title, description, icon, action, onRetry, compact = false }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: compact ? '20px 16px' : '36px 24px',
      gap: '10px',
      background: 'rgba(233, 232, 248, 0.34)',
      border: '1px dashed rgba(94, 149, 221, 0.4)',
      borderRadius: 'var(--ww-radius-md)',
    }}
  >
    <div
      style={{
        width: compact ? 40 : 48,
        height: compact ? 40 : 48,
        borderRadius: '14px',
        background: 'rgba(245, 182, 158, 0.32)',
        border: '1px solid rgba(255, 255, 255, 0.72)',
        display: 'grid',
        placeItems: 'center',
        color: '#8c442b',
      }}
    >
      {icon ?? <CloudOff size={compact ? 20 : 22} />}
    </div>
    <h4 style={{ fontSize: compact ? '0.94rem' : '1.02rem', fontWeight: 700 }}>
      {title}
    </h4>
    <p
      style={{
        fontSize: '0.86rem',
        color: 'var(--ww-ink-secondary)',
        maxWidth: '480px',
        lineHeight: 1.5,
      }}
    >
      {description}
    </p>
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ww-btn ww-btn--secondary ww-btn--sm"
        >
          <RefreshCw size={14} />
          Check Status
        </button>
      )}
      {action}
    </div>
  </div>
);

export const ErrorState: React.FC<StateBoxProps & { onRetry?: () => void }> = ({
  title,
  description,
  onRetry,
  compact = false,
}) => (
  <div
    role="alert"
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: compact ? '20px 16px' : '34px 24px',
      gap: '10px',
      background: 'rgba(245, 182, 158, 0.25)',
      border: '1px solid rgba(201, 88, 69, 0.35)',
      borderRadius: 'var(--ww-radius-md)',
    }}
  >
    <AlertTriangle size={24} color="#a94432" />
    <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h4>
    <p style={{ fontSize: '0.88rem', color: 'var(--ww-ink-secondary)', maxWidth: 460 }}>
      {description}
    </p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="ww-btn ww-btn--secondary ww-btn--sm"
      >
        <RefreshCw size={14} />
        Retry
      </button>
    )}
  </div>
);

interface DataStateViewProps {
  status: DataStatus;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  unavailableTitle?: string;
  unavailableDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  onRetry?: () => void;
  compact?: boolean;
  children?: React.ReactNode;
}

export const DataStateView: React.FC<DataStateViewProps> = ({
  status,
  loadingLabel,
  emptyTitle = 'No data available',
  emptyDescription = 'There are no records to display yet.',
  unavailableTitle = 'Live service data is currently unavailable',
  unavailableDescription = 'Backend and external provider integrations are not connected yet.',
  errorTitle = 'Unable to load data',
  errorDescription = 'An error occurred while checking this data source.',
  onRetry,
  compact = false,
  children,
}) => {
  if (status === 'loading') {
    return <LoadingState label={loadingLabel} compact={compact} />;
  }
  if (status === 'error') {
    return (
      <ErrorState
        title={errorTitle}
        description={errorDescription}
        onRetry={onRetry}
        compact={compact}
      />
    );
  }
  if (status === 'empty') {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        compact={compact}
      />
    );
  }
  if (status === 'unavailable') {
    return (
      <DataUnavailableState
        title={unavailableTitle}
        description={unavailableDescription}
        onRetry={onRetry}
        compact={compact}
      />
    );
  }
  return <>{children}</>;
};
