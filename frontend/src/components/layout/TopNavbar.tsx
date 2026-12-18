import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
} from 'lucide-react';
import { ALL_SEARCHABLE_ROUTES } from '../../config/navigation';
import { useWinterWay } from '../../context/WinterWayContext';
import { NotificationPanel } from '../common/NotificationPanel';

interface TopNavbarProps {
  onOpenMobileMenu: () => void;
  onRequestSignOut: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  onOpenMobileMenu,
  onRequestSignOut,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, globalSearch, setGlobalSearch } = useWinterWay();

  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const rightRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (rightRef.current && !rightRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setAccountOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentPageLabel = useMemo(() => {
    const found = ALL_SEARCHABLE_ROUTES.find((r) => r.to === location.pathname);
    return found ? found.label : 'WinterWay';
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return ALL_SEARCHABLE_ROUTES.filter(
      (r) =>
        r.label.toLowerCase().includes(q) || r.section.toLowerCase().includes(q)
    ).slice(0, 7);
  }, [globalSearch]);

  const initials = useMemo(() => {
    const parts = profile.fullName.trim().split(/\s+/);
    return (parts[0]?.[0] ?? 'W').toUpperCase();
  }, [profile.fullName]);

  return (
    <header className="ww-topbar">
      {/* Left: Mobile Trigger + Global Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flex: 1,
          minWidth: 0,
        }}
      >
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="ww-mobile-menu-btn"
          style={{
            width: 38,
            height: 38,
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.6)',
            background: 'rgba(233, 232, 248, 0.45)',
            color: 'var(--ww-ink-primary)',
            flexShrink: 0,
          }}
        >
          <Menu size={19} />
        </button>

        {/* Search Input with Quick Navigation Dropdown */}
        <div
          ref={searchRef}
          style={{
            position: 'relative',
            flex: '1 1 260px',
            maxWidth: 440,
          }}
        >
          <Search
            size={17}
            style={{
              position: 'absolute',
              left: 15,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'rgba(255,255,255,0.86)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="search"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setSearchFocused(true);
            }}
            placeholder={`Search anything... (${currentPageLabel})`}
            aria-label="Search WinterWay pages and tools"
            style={{
              width: '100%',
              padding: '9px 16px 9px 42px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              background: 'rgba(233, 232, 248, 0.28)',
              color: '#FFFFFF',
              fontSize: '0.88rem',
              outline: 'none',
            }}
            className="ww-topbar-search-input"
          />

          {searchFocused && globalSearch.trim().length > 0 && (
            <div
              className="ww-glass-panel ww-glass-panel--strong ww-animate-enter"
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                right: 0,
                padding: '10px',
                zIndex: 60,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {searchResults.length > 0 ? (
                searchResults.map((res) => (
                  <button
                    key={res.to}
                    type="button"
                    onClick={() => {
                      navigate(res.to);
                      setSearchFocused(false);
                      setGlobalSearch('');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'transparent',
                      textAlign: 'left',
                      color: 'var(--ww-ink-primary)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(141, 185, 240, 0.26)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>{res.label}</span>
                    <span className="ww-badge ww-badge--lavender">{res.section}</span>
                  </button>
                ))
              ) : (
                <div style={{ padding: '10px', fontSize: '0.84rem', color: 'var(--ww-ink-muted)' }}>
                  No matching pages found for &ldquo;{globalSearch}&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Notifications & Account Menu */}
      <div
        ref={rightRef}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setNotifOpen((v) => !v);
            setAccountOpen(false);
          }}
          aria-label="Open notifications"
          style={{
            position: 'relative',
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '1px solid rgba(255, 255, 255, 0.52)',
            background: 'rgba(233, 232, 248, 0.34)',
            color: '#FFFFFF',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Bell size={18} />
        </button>

        <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />

        <button
          type="button"
          onClick={() => {
            setAccountOpen((v) => !v);
            setNotifOpen(false);
          }}
          aria-expanded={accountOpen}
          aria-label="Account menu"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 10px 4px 4px',
            borderRadius: '999px',
            border: '1px solid rgba(255, 255, 255, 0.58)',
            background: 'rgba(233, 232, 248, 0.34)',
            color: '#FFFFFF',
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #8DB9F0 0%, #5E95DD 100%)',
              border: '1px solid rgba(255,255,255,0.85)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: '#FFFFFF',
            }}
          >
            {initials}
          </span>
          <span
            className="ww-topbar-username"
            style={{ fontSize: '0.86rem', fontWeight: 600 }}
          >
            {profile.fullName}
          </span>
          <ChevronDown size={15} />
        </button>

        {accountOpen && (
          <div
            className="ww-glass-panel ww-glass-panel--strong ww-animate-enter"
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 10px)',
              width: 240,
              padding: '12px',
              zIndex: 60,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div
              style={{
                padding: '8px 10px 10px',
                borderBottom: '1px solid rgba(255,255,255,0.55)',
                marginBottom: '4px',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{profile.fullName}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)' }}>
                {profile.email || 'Frontend Preview Session'}
              </div>
            </div>

            <Link
              to="/settings/account"
              onClick={() => setAccountOpen(false)}
              style={dropdownItemStyle}
            >
              <User size={15} />
              My Account
            </Link>
            <Link
              to="/settings/profile"
              onClick={() => setAccountOpen(false)}
              style={dropdownItemStyle}
            >
              <Settings size={15} />
              Edit Profile
            </Link>
            <button
              type="button"
              onClick={() => {
                setAccountOpen(false);
                onRequestSignOut();
              }}
              style={{
                ...dropdownItemStyle,
                border: 'none',
                background: 'transparent',
                color: '#9c3a28',
                width: '100%',
                textAlign: 'left',
              }}
            >
              <LogOut size={15} />
              Sign Out (Reset Preview)
            </button>
          </div>
        )}
      </div>

      <style>{`
        .ww-topbar-search-input::placeholder {
          color: rgba(255, 255, 255, 0.85);
        }
        @media (max-width: 640px) {
          .ww-topbar-username {
            display: none;
          }
        }
      `}</style>
    </header>
  );
};

const dropdownItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '9px',
  padding: '8px 10px',
  borderRadius: '10px',
  fontSize: '0.86rem',
  fontWeight: 600,
  color: 'var(--ww-ink-primary)',
};
