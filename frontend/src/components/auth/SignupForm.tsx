import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useWinterWay } from '../../context/WinterWayContext';

export const SignupForm: React.FC = () => {
  const navigate = useNavigate();
  const { updateProfile } = useWinterWay();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      next.terms = 'You must accept the Terms & Conditions to continue.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!validate()) return;

    updateProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      frontendSessionMode: 'preview',
    });
    setNotice(
      'Registration details validated locally. Creating live accounts requires backend integration, which is not connected yet.'
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
        <BrandLogo variant="dark" size="md" />
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: '4px' }}>
          Create Account
        </h2>
        <p style={{ fontSize: '0.86rem', color: 'var(--ww-ink-secondary)' }}>
          Prepare for safer winter travel with WinterWay
        </p>
      </div>

      {/* Full Name */}
      <div>
        <div className="ww-auth-input-wrap">
          <span className="ww-auth-input-icon">
            <User size={18} />
          </span>
          <input
            type="text"
            aria-label="Full Name"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
            }}
            className={`ww-auth-input ${errors.fullName ? 'ww-auth-input--error' : ''}`}
          />
        </div>
        {errors.fullName && (
          <p role="alert" style={{ fontSize: '0.77rem', color: '#b53f2c', marginTop: 4, paddingLeft: 14 }}>
            {errors.fullName}
          </p>
        )}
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
              if (errors.email) setErrors((p) => ({ ...p, email: '' }));
            }}
            className={`ww-auth-input ${errors.email ? 'ww-auth-input--error' : ''}`}
          />
        </div>
        {errors.email && (
          <p role="alert" style={{ fontSize: '0.77rem', color: '#b53f2c', marginTop: 4, paddingLeft: 14 }}>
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
            placeholder="Password (min. 8 characters)"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: '' }));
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
          <p role="alert" style={{ fontSize: '0.77rem', color: '#b53f2c', marginTop: 4, paddingLeft: 14 }}>
            {errors.password}
          </p>
        )}
      </div>

      {/* Confirm Password */}
      <div>
        <div className="ww-auth-input-wrap">
          <span className="ww-auth-input-icon">
            <Lock size={18} />
          </span>
          <input
            type={showConfirm ? 'text' : 'password'}
            aria-label="Confirm Password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
            }}
            className={`ww-auth-input ${errors.confirmPassword ? 'ww-auth-input--error' : ''}`}
          />
          <button
            type="button"
            className="ww-auth-eye"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
          >
            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p role="alert" style={{ fontSize: '0.77rem', color: '#b53f2c', marginTop: 4, paddingLeft: 14 }}>
            {errors.confirmPassword}
          </p>
        )}
      </div>

      {/* Terms */}
      <div>
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => {
              setAcceptedTerms(e.target.checked);
              if (errors.terms) setErrors((p) => ({ ...p, terms: '' }));
            }}
            style={{ marginTop: 2 }}
          />
          <span>
            I agree to the WinterWay safety terms and privacy notice (frontend preview).
          </span>
        </label>
        {errors.terms && (
          <p role="alert" style={{ fontSize: '0.77rem', color: '#b53f2c', marginTop: 4 }}>
            {errors.terms}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="ww-btn ww-btn--primary"
        style={{ width: '100%', padding: '13px 22px', fontSize: '0.98rem' }}
      >
        <span>Create Account</span>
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
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <Info size={16} color="#28589a" style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ lineHeight: 1.45 }}>{notice}</span>
          </div>
          <button
            type="button"
            className="ww-btn ww-btn--secondary ww-btn--sm"
            onClick={() => navigate('/dashboard')}
          >
            Preview WinterWay Dashboard →
          </button>
        </div>
      )}

      <p style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--ww-ink-secondary)' }}>
        Already have an account?{' '}
        <Link to="/signin" style={{ color: '#2b6cb0', fontWeight: 700 }}>
          Sign In
        </Link>
      </p>
    </form>
  );
};
