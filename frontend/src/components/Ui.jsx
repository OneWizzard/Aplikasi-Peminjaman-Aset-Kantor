import { ASSET_STATUS_META, LOAN_STATUS_META } from '../utils/format';

export function AssetTag({ code, className = '' }) {
  if (!code) return null;
  return (
    <span
      className={`inline-flex items-center rounded bg-raised px-2 py-0.5 font-mono text-xs font-medium tracking-[0.02em] text-ink ring-1 ring-inset ring-line-strong tabular-nums ${className}`}
    >
      {code}
    </span>
  );
}

export function StatusBadge({ type = 'loan', status }) {
  const map = type === 'asset' ? ASSET_STATUS_META : LOAN_STATUS_META;
  const meta = map[status] || {
    label: status || '—',
    dotClass: 'bg-ink-muted',
    textClass: 'text-ink-muted',
  };

  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${meta.textClass}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      <span className="whitespace-nowrap">{meta.label}</span>
    </span>
  );
}

export function Banner({ banner, onClose }) {
  if (!banner) return null;
  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
        banner.type === 'success'
          ? 'border-accent/20 bg-accent-soft text-accent'
          : 'border-sem-danger/20 bg-sem-dangerSoft text-sem-danger'
      }`}
    >
      <span>{banner.message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-xs font-medium underline underline-offset-2 opacity-80 transition-opacity hover:opacity-100"
      >
        Tutup
      </button>
    </div>
  );
}
