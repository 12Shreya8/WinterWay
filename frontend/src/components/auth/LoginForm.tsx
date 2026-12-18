import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useWinterWay } from '../../context/WinterWayContext';

export const LoginForm: React.FC = () => {
  const navigate = useNavigate();
  const { updateProfile } = useWinterWay();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!validate()) {
      setValidated(false);
      return;
    }

    setValidated(true);
    updateProfile({
      email: email.trim(),
      frontendSessionMode: 'preview',
    });
    setNotice(
      'Frontend validation passed. Backend authentication is not connected yet, so no account session has been authenticated. You can preview the application UI below.'
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
        <BrandLogo variant="dark" size="lg" />
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '6px', color: 'var(--ww-ink-primary)' }}>
          Welcome Back!
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--ww-ink-secondary)' }}>
          Sign in to continue your winter journey
        </p>
      </div>

      {/* Email */}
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
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            className={`ww-auth-input ${errors.email ? 'ww-auth-input--error' : ''}`}
          />
        </div>
        {errors.email && (
          <p role="alert" style={{ fontSize: '0.78rem', color: '#b53f2c', marginTop: 5, paddingLeft: 14 }}>
            {errors.email}
          </p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className="ww-auth-input-wrap">
          <span className="ww-auth-input-icon">
            <Lock size={18} />
          </span>
          <input
            type={showPassword ? 'text' : 'password'}
            aria-label="Password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            className={`ww-auth-input ${errors.password ? 'ww-auth-input--error' : ''}`}
          />
          <button
            type="button"
            className="ww-auth-eye"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.password && (
          <p role="alert" style={{ fontSize: '0.78rem', color: '#b53f2c', marginTop: 5, paddingLeft: 14 }}>
            {errors.password}
          </p>
        )}
      </div>

      {/* Remember Me & Forgot Password */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '0.86rem',
          padding: '0 4px',
        }}
      >
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <span>Remember me</span>
        </label>

        <Link
          to="/forgot-password"
          style={{ fontWeight: 600, color: 'var(--ww-ink-primary)' }}
        >
          Forgot Password?
        </Link>
      </div>

      {/* Sign In Button */}
      <button
        type="submit"
        className="ww-btn ww-btn--primary"
        style={{ width: '100%', padding: '13px 22px', fontSize: '1rem' }}
      >
        <span>Sign In</span>
        <ArrowRight size={18} />
      </button>

      {notice && (
        <div
          role="status"
          style={{
            background: 'rgba(255, 255, 255, 0.78)',
            border: '1px solid rgba(94, 149, 221, 0.45)',
            borderRadius: '14px',
            padding: '12px 14px',
            fontSize: '0.82rem',
            color: 'var(--ww-ink-primary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <Info size={16} color="#28589a" style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ lineHeight: 1.45 }}>{notice}</span>
          </div>
          {validated && (
            <button
              type="button"
              className="ww-btn ww-btn--secondary ww-btn--sm"
              onClick={() => navigate('/dashboard')}
            >
              Open Dashboard Preview →
            </button>
          )}
        </div>
      )}

      {/* Divider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: 'var(--ww-ink-muted)',
          fontSize: '0.82rem',
        }}
      >
        <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.65)' }} />
        <span>or</span>
        <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.65)' }} />
      </div>

      {/* Visual-only Google Sign-In button (no external auth connected) */}
      <button
        type="button"
        className="ww-btn ww-btn--ghost"
        style={{
          width: '100%',
          padding: '12px 20px',
          background: 'rgba(255, 255, 255, 0.42)',
          borderColor: 'rgba(255, 255, 255, 0.85)',
        }}
        onClick={() => {
          setValidated(false);
          setNotice(
            'Google Sign-In is a visual element only. External OAuth integration is not connected in this frontend phase.'
          );
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      <p style={{ textAlign: 'center', fontSize: '0.88rem', color: 'var(--ww-ink-secondary)' }}>
        Don&apos;t have an account?{' '}
        <Link to="/signup" style={{ color: '#2b6cb0', fontWeight: 700 }}>
          Sign Up
        </Link>
      </p>
    </form>
  );
};
