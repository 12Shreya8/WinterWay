import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, LogOut, Mountain, X } from 'lucide-react';
import { SIDEBAR_NAV } from '../../config/navigation';
import { BrandLogo } from '../common/BrandLogo';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  onRequestSignOut,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'journey-planner': location.pathname.startsWith('/journey-planner'),
    'winter-intelligence': location.pathname.startsWith('/winter-intelligence'),
    'my-vehicle': location.pathname.startsWith('/vehicle'),
    winterwatch: location.pathname.startsWith('/winterwatch'),
    settings: location.pathname.startsWith('/settings'),
  });

  useEffect(() => {
    SIDEBAR_NAV.forEach((item) => {
      if (item.basePath && location.pathname.startsWith(item.basePath)) {
        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="ww-sidebar-backdrop-mobile"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Application Sidebar"
        className={`ww-sidebar ${mobileOpen ? 'ww-sidebar--open' : ''}`}
      >
        {/* Top Logo Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 6px 10px',
          }}
        >
          <Link to="/dashboard" onClick={onCloseMobile}>
            <BrandLogo variant="light" size="md" />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="ww-mobile-menu-btn"
            style={{
              width: 32,
              height: 32,
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.45)',
              background: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="ww-sidebar-nav">
          {SIDEBAR_NAV.map((item) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const isActiveDirect = item.to ? location.pathname === item.to : false;
            const isActiveGroup = item.basePath
              ? location.pathname.startsWith(item.basePath)
              : false;
            const isOpen = Boolean(openGroups[item.id]);

            if (!hasChildren && item.to) {
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={`ww-nav-item ${isActiveDirect ? 'ww-nav-item--active' : ''}`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={18} strokeWidth={2} />
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            }

            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(item.id)}
                  className={`ww-nav-item ${isActiveGroup ? 'ww-nav-item--active' : ''}`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={18} strokeWidth={2} />
                    <span>{item.label}</span>
                  </span>
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>

                {isOpen && item.children && (
                  <div className="ww-nav-submenu">
                    {item.children.map((sub) => {
                      const subActive = location.pathname === sub.to;
                      return (
                        <button
                          key={sub.to}
                          type="button"
                          onClick={() => {
                            navigate(sub.to);
                            onCloseMobile();
                          }}
                          className={`ww-nav-subitem ${
                            subActive ? 'ww-nav-subitem--active' : ''
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}

                    {item.id === 'settings' && (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMobile();
                          onRequestSignOut();
                        }}
                        className="ww-nav-subitem"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          color: '#ffe3d8',
                        }}
                      >
                        <LogOut size={14} />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Atmospheric Card matching Image 3 */}
        <div className="ww-sidebar-promo">
          <Mountain size={26} strokeWidth={1.6} />
          <div style={{ fontSize: '0.88rem', fontWeight: 600, lineHeight: 1.35 }}>
            Travel Smart.
            <br />
            Stay Safe.
          </div>
          <svg
            width="120"
            height="14"
            viewBox="0 0 120 14"
            fill="none"
            aria-hidden="true"
            style={{ opacity: 0.7 }}
          >
            <path
              d="M2 10C28 2 52 12 76 6C95 1 108 6 118 4"
              stroke="url(#wwWave)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="wwWave" x1="2" y1="6" x2="118" y2="6" gradientUnits="userSpaceOnUse">
                <stop stopColor="#8DB9F0" />
                <stop offset="0.5" stopColor="#E9E8F8" />
                <stop offset="1" stopColor="#F5B69E" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div
          style={{
            fontSize: '0.74rem',
            color: 'rgba(255, 255, 255, 0.78)',
            textAlign: 'center',
            lineHeight: 1.4,
          }}
        >
          © 2026 WinterWay
          <br />
          All rights reserved.
        </div>
      </aside>
    </>
  );
};
