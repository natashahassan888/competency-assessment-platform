import React from 'react';
import { X, Loader2 } from 'lucide-react';

export type BadgeTone = 'success' | 'warning' | 'error' | 'terracotta' | 'sage' | 'neutral';

export function StatusBadge({
  tone = 'neutral',
  children,
  dot = false,
  className = '',
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={`sa-badge sa-badge-${tone} ${className}`}>
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: 'currentColor',
            display: 'inline-block',
          }}
        />
      )}
      {children}
    </span>
  );
}

export function StatCard({
  icon,
  label,
  value,
  meta,
  accent = 'terracotta',
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  accent?: 'terracotta' | 'sage';
}) {
  const iconStyle =
    accent === 'sage'
      ? { backgroundColor: '#E9F0EE', color: '#385A53' }
      : { backgroundColor: '#F5E8E0', color: '#B5673E' };

  return (
    <div className="sa-card p-3 p-md-4 h-100 d-flex align-items-center gap-3">
      <div className="sa-icon-tile" style={iconStyle}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="small text-taupe fw-medium lh-sm">{label}</div>
        <div
          className="fw-bold text-ink mt-1 lh-1"
          style={{ fontSize: '1.65rem', letterSpacing: '-0.02em' }}
        >
          {value}
        </div>
        {meta && <div className="small text-taupe mt-1">{meta}</div>}
      </div>
    </div>
  );
}

export function ReadinessRing({
  percentage,
  size = 86,
  strokeWidth = 7,
  color = '#B5673E',
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage || 0)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}
      role="img"
      aria-label={`${clamped}%`}
    >
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EFEAE0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div
        className="d-flex align-items-center justify-content-center fw-bold text-ink"
        style={{
          position: 'absolute',
          inset: 0,
          fontSize: size >= 80 ? '1rem' : '0.85rem',
        }}
      >
        {clamped}%
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-5 px-3">
      {icon && (
        <div
          className="sa-icon-tile mx-auto mb-3"
          style={{ width: 48, height: 48, backgroundColor: '#EFEAE0', color: '#6E655D' }}
        >
          {icon}
        </div>
      )}
      <div className="fw-semibold text-ink mb-1">{title}</div>
      {description && <div className="small text-taupe mb-3 mx-auto" style={{ maxWidth: 380 }}>{description}</div>}
      {action}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="d-flex align-items-center justify-content-center gap-2 py-5 text-taupe small">
      <Loader2 size={16} className="sa-spin" />
      <span>{label}</span>
      <style>{`
        @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .sa-spin { animation: saSpin 0.8s linear infinite; }
      `}</style>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="sa-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="sa-modal" onClick={(e) => e.stopPropagation()}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-semibold text-ink mb-0" style={{ fontSize: '1.08rem' }}>
            {title}
          </h5>
          <button
            type="button"
            className="btn btn-sm p-1 border-0 bg-transparent text-taupe"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mb-3">{children}</div>
        {footer && <div className="d-flex justify-content-end gap-2 pt-2 border-top">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn btn-outline-stone" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-terracotta" onClick={onConfirm} disabled={loading}>
            {loading ? 'Submitting...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-taupe small">{message}</div>
    </Modal>
  );
}
