export const PATTERNS = {
  fullName: /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ\s'-]*$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  orgName: /^[A-Za-z0-9][A-Za-z0-9\s&.,'()/-]*$/,
  httpUrl: /^https?:\/\/[^\s/$.?#][^\s]*$/i,
  skill: /^[A-Za-z0-9][A-Za-z0-9\s+#./-]*$/,
  certificateCode: /^SA-\d{4}-[A-Z0-9]{8}$/,
};

export interface PasswordCheck {
  label: string;
  met: boolean;
}

export function getPasswordChecks(password: string): PasswordCheck[] {
  return [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'One lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'One number (0-9)', met: /\d/.test(password) },
    { label: 'One special character (!@#$%...)', met: /[^A-Za-z0-9\s]/.test(password) },
  ];
}

export function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: 'Enter a password', color: '#E4DCD0' };
  const checks = getPasswordChecks(password);
  const metCount = checks.filter((c) => c.met).length;
  if (metCount <= 2) return { score: 25, label: 'Weak', color: '#A64438' };
  if (metCount === 3) return { score: 50, label: 'Fair', color: '#A6721A' };
  if (metCount === 4) return { score: 75, label: 'Good', color: '#B5673E' };
  return { score: 100, label: 'Strong', color: '#3B7A57' };
}

export function validateRequired(value: string, label = 'This field'): string {
  if (!value || !value.trim()) return `${label} is required.`;
  return '';
}

export function validateFullName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
  if (trimmed.length > 80) return 'Full name cannot exceed 80 characters.';
  if (/\d/.test(trimmed)) return 'Full name cannot contain numbers.';
  if (!PATTERNS.fullName.test(trimmed)) {
    return 'Only letters, spaces, hyphens, and apostrophes are allowed.';
  }
  return '';
}

export function validateEmail(value: string): string {
  if (!value || !value.trim()) return 'Email address is required.';
  if (/\s/.test(value)) return 'Email cannot contain spaces.';
  if (!PATTERNS.email.test(value.trim())) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(value: string): string {
  if (!value) return 'Password is required.';
  const checks = getPasswordChecks(value);
  const failed = checks.find((c) => !c.met);
  if (failed) return `Password must include: ${failed.label.toLowerCase()}.`;
  return '';
}

export function validateConfirmPassword(password: string, confirm: string): string {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return '';
}

export function validateOrganizationName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'Organization name is required.';
  if (trimmed.length < 2) return 'Organization name must be at least 2 characters.';
  if (trimmed.length > 120) return 'Organization name cannot exceed 120 characters.';
  if (!PATTERNS.orgName.test(trimmed)) {
    return 'Use letters, numbers, spaces, and standard business punctuation only.';
  }
  return '';
}

export function validateUrl(value: string, required = false, label = 'URL'): string {
  const trimmed = value.trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (/\s/.test(trimmed)) return `${label} cannot contain spaces.`;
  if (!PATTERNS.httpUrl.test(trimmed)) {
    return `${label} must start with http:// or https://.`;
  }
  try {
    new URL(trimmed);
    return '';
  } catch {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
}

export function validateHeadline(value: string, required = false): string {
  const trimmed = value.trim();
  if (!trimmed) return required ? 'Headline is required.' : '';
  if (trimmed.length < 5) return 'Headline must be at least 5 characters.';
  if (trimmed.length > 120) return 'Headline cannot exceed 120 characters.';
  return '';
}

export function validateSkill(skill: string, existingSkills: string[] = []): string {
  const trimmed = skill.trim();
  if (!trimmed) return 'Skill name cannot be empty.';
  if (trimmed.length < 2) return 'Skill must be at least 2 characters.';
  if (trimmed.length > 50) return 'Skill cannot exceed 50 characters.';
  if (!PATTERNS.skill.test(trimmed)) {
    return 'Use letters, numbers, spaces, +, #, ., /, or - only.';
  }
  const lower = trimmed.toLowerCase();
  if (existingSkills.some((s) => s.trim().toLowerCase() === lower)) {
    return `"${trimmed}" is already added.`;
  }
  return '';
}

export function validateDescription(
  value: string,
  { min = 10, max = 2000, required = true, label = 'Description' } = {},
): string {
  const trimmed = value.trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (trimmed.length < min) return `${label} must be at least ${min} characters.`;
  if (trimmed.length > max) return `${label} cannot exceed ${max} characters.`;
  return '';
}

export function validateNumber(
  value: number | string,
  { min = 0, max = 1000000, integer = false, label = 'Value', required = true } = {},
): string {
  if (value === '' || value === null || value === undefined) {
    return required ? `${label} is required.` : '';
  }
  const num = Number(value);
  if (Number.isNaN(num)) return `${label} must be a valid number.`;
  if (integer && !Number.isInteger(num)) return `${label} must be a whole number.`;
  if (num < min) return `${label} must be at least ${min}.`;
  if (num > max) return `${label} cannot exceed ${max}.`;
  return '';
}

export function validateDate(value: string, { allowPast = false, label = 'Date' } = {}): string {
  if (!value) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return `Enter a valid ${label.toLowerCase()} (YYYY-MM-DD).`;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return `Invalid ${label.toLowerCase()}.`;
  if (!allowPast) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (parsed < today) return `${label} cannot be in the past.`;
  }
  return '';
}

export function validateCertificateCode(value: string): string {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) return 'Certificate ID is required.';
  if (!PATTERNS.certificateCode.test(trimmed)) {
    return 'Format must be SA-YYYY-XXXXXXXX (e.g. SA-2026-02DD1034).';
  }
  return '';
}

export function validateDropdown(value: string, allowed: readonly string[], label = 'Selection'): string {
  if (!value || !allowed.includes(value)) return `Select a valid ${label.toLowerCase()}.`;
  return '';
}

export function getFieldClass(
  baseClass: string,
  touched: boolean,
  error: string,
  hasValue: boolean,
): string {
  if (!touched) return baseClass;
  if (error) return `${baseClass} is-invalid`;
  if (hasValue) return `${baseClass} is-valid`;
  return baseClass;
}
