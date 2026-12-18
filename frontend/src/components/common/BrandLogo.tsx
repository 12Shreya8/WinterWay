import React from 'react';
import { Snowflake } from 'lucide-react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
}) => {
  const iconSizes = { sm: 22, md: 28, lg: 36 };
  const fontSizes = { sm: '1.1rem', md: '1.4rem', lg: '1.8rem' };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'sm' ? '8px' : '10px',
        fontWeight: 700,
        fontSize: fontSizes[size],
        letterSpacing: '-0.02em',
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#8DB9F0',
          filter: 'drop-shadow(0 2px 8px rgba(141, 185, 240, 0.45))',
        }}
      >
        <Snowflake size={iconSizes[size]} strokeWidth={2.2} />
      </span>
      <span>
        <span
          style={{
            color: variant === 'light' ? '#FFFFFF' : '#1A2942',
          }}
        >
          Winter
        </span>
        <span style={{ color: '#F5B69E' }}>Way</span>
      </span>
    </span>
  );
};
