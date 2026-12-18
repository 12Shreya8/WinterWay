import React from 'react';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'subtle' | 'peach' | 'blue';
  padding?: string;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  variant = 'default',
  padding = '22px',
  className = '',
  style,
  children,
  ...rest
}) => {
  const variantClass =
    variant === 'default' ? '' : `ww-glass-panel--${variant}`;

  return (
    <div
      className={`ww-glass-panel ${variantClass} ${className}`.trim()}
      style={{ padding, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
};
