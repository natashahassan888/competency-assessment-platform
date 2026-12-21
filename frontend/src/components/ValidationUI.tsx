import React from 'react';
import { Check, Circle } from 'lucide-react';
import { getPasswordChecks, getPasswordStrength } from '../utils/validation';

export function FieldFeedback({
  error,
  hint,
  touched,
  validText,
}: {
  error?: string;
  hint?: string;
  touched?: boolean;
  validText?: string;
}) {
  if (touched && error) {
    return (
      <div className="sa-field-error" role="alert">
        {error}
      </div>
    );
  }
  if (touched && !error && validText) {
    return <div className="sa-field-valid">{validText}</div>;
  }
  if (hint) {
    return <div className="sa-field-hint">{hint}</div>;
  }
  return null;
}

export function PasswordChecklist({ password }: { password: string }) {
  const checks = getPasswordChecks(password);
  const strength = getPasswordStrength(password);

  return (
    <div className="mt-2">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span className="text-taupe" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
          Password strength
        </span>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: strength.color === '#E4DCD0' ? '#6E655D' : strength.color }}>
          {strength.label}
        </span>
      </div>
      <div className="sa-meter mb-2" style={{ height: 5 }}>
        <div
          style={{
            height: '100%',
            width: `${strength.score}%`,
            backgroundColor: strength.color,
            borderRadius: 99,
            transition: 'width 0.25s ease, background-color 0.25s ease',
          }}
        />
      </div>
      <ul className="list-unstyled mb-0 d-flex flex-column gap-1">
        {checks.map((c) => (
          <li
            key={c.label}
            className="d-flex align-items-center gap-1"
            style={{
              fontSize: '0.75rem',
              color: c.met ? '#3B7A57' : '#6E655D',
              fontWeight: c.met ? 500 : 400,
            }}
          >
            {c.met ? <Check size={12} strokeWidth={2.5} /> : <Circle size={10} />}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
