import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

// Original terracotta contour drawing shared by public pages.
export function Identity() {
  return (
    <section className="identity">
      <Link to="/" aria-label="Home">
        <BrandLogo variant="light" size="lg" />
      </Link>
      <h1>
        Show your work.
        <br />
        <i>Make it count.</i>
      </h1>
      <svg viewBox="0 0 600 430" aria-hidden="true">
        {Array.from({ length: 31 }, (_, n) => (
          <path
            key={n}
            transform={
              'translate(305 229) rotate(' +
              n * 1.6 +
              ') scale(' +
              (1 - n * 0.029) +
              ') translate(-305 -229)'
            }
            fill="none"
            stroke={n % 5 ? '#bda991' : '#eb9e71'}
            d="M34 245C12 115 200 165 234 57S519 4 514 136S636 296 478 369S315 337 192 411S54 348 34 245Z"
          />
        ))}
        <path
          stroke="#ed9562"
          strokeWidth="4"
          strokeDasharray="8 5"
          fill="none"
          d="M95 334L176 237L255 261L361 125L470 163"
        />
        {[
          [95, 334],
          [176, 237],
          [255, 261],
          [361, 125],
          [470, 163],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="9" fill="#ed9562" stroke="#2a2521" strokeWidth="4" />
        ))}
      </svg>
    </section>
  );
}
