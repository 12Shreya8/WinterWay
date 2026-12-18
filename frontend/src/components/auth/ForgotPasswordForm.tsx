import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, KeyRound, Mail } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

export const ForgotPasswordForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Email address is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setSubmittedNotice(
      'Frontend-Only Notice: Password recovery emails cannot be sent because backend authentication and mail services are not yet integrated.'
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
        <BrandLogo variant="dark" size="lg" />
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '16px',
            background: 'rgba(141, 185, 240, 0.3)',
            display: 'grid',
            placeItems: 'center',
            marginTop: '8px',
            color: '#28589a',
          }}
        >
          <KeyRound size={22} />
        </div>
        <h2 style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '4px' }}>
          Forgot Password?
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--ww-ink-secondary)', lineHeight: 1.5 }}>
          Enter your registered email address to request a password reset link.
        </p>
      </div>

      <div>
        <div className="ww-auth-input-wrap">
          <span className="ww-auth-input-icon">
            <Mail size={18} />
          </span>
          <input
            type="email"
            aria-label="Email Address"
            placeholder="Email Address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            className={`ww-auth-input ${error ? 'ww-auth-input--error' : ''}`}
          />
        </div>
        {error && (
          <p role="alert" style={{ fontSize: '0.78rem', color: '#b53f2c', marginTop: 5, paddingLeft: 14 }}>
            {error}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="ww-btn ww-btn--primary"
        style={{ width: '100%', padding: '13px 22px', fontSize: '0.98rem' }}
      >
        Reset Password
      </button>

      {submittedNotice && (
        <div
          role="status"
          style={{
            background: 'rgba(245, 182, 158, 0.34)',
            border: '1px solid rgba(255, 255, 255, 0.78)',
            borderRadius: '14px',
            padding: '12px 14px',
            fontSize: '0.83rem',
            color: 'var(--ww-ink-primary)',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            lineHeight: 1.5,
          }}
        >
          <Info size={16} color="#8c442b" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{submittedNotice}</span>
        </div>
      )}

      <Link
        to="/signin"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontSize: '0.88rem',
          fontWeight: 600,
          color: '#2b6cb0',
        }}
      >
        <ArrowLeft size={16} />
        Return to Sign In
      </Link>
    </form>
  );
};
