import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function BrandMark({ className = '' }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="4" width="16" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="6.25" cy="10" r="1.25" fill="currentColor" />
      <line x1="9.5" y1="8.25" x2="14.5" y2="8.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="9.5" y1="11.75" x2="13" y2="11.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const roleLabel = user?.role === 'ADMIN' ? 'Admin' : 'Karyawan';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-6">
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark className="shrink-0 text-ink" />
          <span className="truncate text-[15px] font-semibold text-ink">Peminjaman Aset</span>
          <span className="hidden text-sm text-line-strong sm:inline" aria-hidden="true">
            /
          </span>
          <span className="hidden text-sm text-ink-muted sm:inline">{roleLabel}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-baseline gap-2 sm:flex">
            <span className="text-sm font-medium text-ink">{user?.fullName}</span>
            <span className="font-mono text-xs text-ink-muted">@{user?.username}</span>
          </div>

          <span className="hidden h-4 w-px bg-line sm:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={logout}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink active:scale-[0.98]"
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
