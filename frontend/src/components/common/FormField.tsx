import React from 'react';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
    <label
      htmlFor={htmlFor}
      style={{
        fontSize: '0.86rem',
        fontWeight: 600,
        color: 'var(--ww-ink-primary)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
      }}
    >
      <span>{label}</span>
      {required && <span style={{ color: '#c95845' }}>*</span>}
    </label>
    {children}
    {error ? (
      <span
        role="alert"
        style={{ fontSize: '0.8rem', fontWeight: 500, color: '#b53f2c' }}
      >
        {error}
      </span>
    ) : hint ? (
      <span style={{ fontSize: '0.78rem', color: 'var(--ww-ink-muted)' }}>{hint}</span>
    ) : null}
  </div>
);
