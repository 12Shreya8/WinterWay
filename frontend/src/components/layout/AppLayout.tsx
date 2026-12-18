import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import appBg from '../../../images/background image to use.jpg';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import { Modal } from '../common/Modal';
import { useWinterWay } from '../../context/WinterWayContext';
import '../../styles/layout.css';

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const { resetSession } = useWinterWay();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);

  const confirmSignOut = () => {
    resetSession();
    setSignOutModalOpen(false);
    navigate('/signin');
  };

  return (
    <div
      className="ww-app-shell"
      style={{
        backgroundImage: `url("${appBg}")`,
      }}
    >
      <div className="ww-app-backdrop" aria-hidden="true" />
      <SnowfallOverlay subtle />

      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onRequestSignOut={() => setSignOutModalOpen(true)}
      />

      <div className="ww-main-column">
        <TopNavbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onRequestSignOut={() => setSignOutModalOpen(true)}
        />

        <main className="ww-main-content">
          <Outlet />
        </main>
      </div>

      <Modal
        open={signOutModalOpen}
        onClose={() => setSignOutModalOpen(false)}
        title="Sign Out of Frontend Preview"
        subtitle="No backend authentication session is active."
        footer={
          <>
            <button
              type="button"
              className="ww-btn ww-btn--secondary ww-btn--sm"
              onClick={() => setSignOutModalOpen(false)}
            >
              Stay on Page
            </button>
            <button
              type="button"
              className="ww-btn ww-btn--primary ww-btn--sm"
              onClick={confirmSignOut}
            >
              Reset Preview &amp; Go to Sign In
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.92rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.55 }}>
          Signing out in frontend-only mode resets your preview profile details and
          returns you to the Sign In screen. Real session termination will be wired once
          authentication APIs are integrated.
        </p>
      </Modal>
    </div>
  );
};
