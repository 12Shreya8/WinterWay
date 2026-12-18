import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  pill?: boolean;
  style?: React.CSSProperties;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  pill = true,
  style,
}) => {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        ...style,
      }}
    >
      <Search
        size={17}
        style={{
          position: 'absolute',
          left: '15px',
          color: 'var(--ww-ink-muted)',
          pointerEvents: 'none',
        }}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`ww-input ${pill ? 'ww-input--pill' : ''}`}
        style={{
          paddingLeft: '42px',
          paddingRight: value ? '36px' : '16px',
          paddingTop: '10px',
          paddingBottom: '10px',
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          style={{
            position: 'absolute',
            right: '10px',
            background: 'transparent',
            border: 'none',
            color: 'var(--ww-ink-muted)',
            display: 'grid',
            placeItems: 'center',
            padding: '4px',
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
};
