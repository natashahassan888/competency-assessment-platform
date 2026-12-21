import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

export function BrandLogo({ variant = 'dark', size = 'md', subtitle }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 26 : size === 'lg' ? 38 : 30;
  const fontSize = size === 'sm' ? '0.96rem' : size === 'lg' ? '1.38rem' : '1.08rem';
  const textColor = variant === 'light' ? '#F5F1EA' : '#24201C';
  const subColor = variant === 'light' ? '#B8AFA4' : '#6E655D';

  return (
    <span className="d-inline-flex align-items-center gap-2 text-decoration-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <path
          d="M18 3L30.5 10.2V16.8L18 9.6L5.5 16.8V10.2L18 3Z"
          fill="#385A53"
        />
        <path
          d="M5.5 14.5L18 21.7L24.5 18L30.5 21.4L18 28.6L5.5 21.4V14.5Z"
          fill="#B5673E"
        />
        <path
          d="M5.5 21.8L18 29L30.5 21.8V26.2L18 33.4L5.5 26.2V21.8Z"
          fill={variant === 'light' ? '#D68C61' : '#8A4B2B'}
        />
      </svg>
      <span className="d-flex flex-column lh-1">
        <span
          style={{
            fontSize,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            color: textColor,
          }}
        >
          SkillAssess AI
        </span>
        {subtitle && (
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 500,
              color: subColor,
              marginTop: 3,
            }}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
