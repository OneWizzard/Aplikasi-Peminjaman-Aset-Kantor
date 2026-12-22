import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, hasDateOverlap } from '../utils/format';

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_LABELS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function toIso(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DateRangePicker({ startDate, endDate, minDate, bookedRanges = [], onChange, onConflict }) {
  const [view, setView] = useState(() => {
    const base = startDate || minDate;
    const [y, m] = base.split('-').map(Number);
    return { year: y, month: m - 1 };
  });

  const minYm = useMemo(() => {
    const [y, m] = minDate.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [minDate]);

  const canPrev = view.year > minYm.year || (view.year === minYm.year && view.month > minYm.month);

  const cells = useMemo(() => {
    const firstWeekday = (new Date(view.year, view.month, 1).getDay() + 6) % 7; // Sen = 0
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const list = Array(firstWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      list.push(toIso(view.year, view.month, d));
    }
    return list;
  }, [view]);

  function shiftMonth(delta) {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function handlePick(iso) {
    if (!startDate || (startDate && endDate)) {
      onChange(iso, '');
      return;
    }
    if (iso < startDate) {
      onChange(iso, '');
      return;
    }
    const conflict = hasDateOverlap(startDate, iso, bookedRanges);
    if (conflict) {
      onConflict?.(conflict);
      return;
    }
    onChange(startDate, iso);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-line-strong bg-canvas px-3 py-2">
          <p className="text-xs text-ink-muted">Tanggal pinjam</p>
          <p className="mt-1 font-mono text-sm text-ink tabular-nums">
            {startDate ? formatDate(startDate) : 'Pilih tanggal'}
          </p>
        </div>
        <div className="rounded-lg border border-line-strong bg-canvas px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">Tanggal kembali</p>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => onChange('', '')}
                className="text-xs font-medium text-ink-secondary underline underline-offset-2 hover:text-ink"
              >
                Reset
              </button>
            )}
          </div>
          <p className="mt-1 font-mono text-sm text-ink tabular-nums">
            {endDate ? formatDate(endDate) : 'Pilih tanggal'}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-line-strong bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => shiftMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary transition-colors hover:bg-raised hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
          <span className="text-sm font-medium text-ink">
            {MONTH_LABELS[view.month]} {view.year}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-ink-muted">
          {DAY_LABELS.map((label) => (
            <span key={label} className="py-1">
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, idx) => {
            if (!iso) return <span key={`empty-${idx}`} />;
            const isPast = iso < minDate;
            const isBooked = Boolean(hasDateOverlap(iso, iso, bookedRanges));
            const disabled = isPast || isBooked;
            const isEdge = iso === startDate || iso === endDate;
            const inRange = Boolean(startDate && endDate && iso > startDate && iso < endDate);
            const day = Number(iso.slice(8, 10));

            let cls = 'text-ink hover:bg-raised';
            if (isBooked) {
              cls = 'cursor-not-allowed bg-sem-warnSoft text-sem-warn line-through';
            } else if (isPast) {
              cls = 'cursor-not-allowed text-ink-muted/40';
            } else if (isEdge) {
              cls = 'bg-ink font-medium text-surface';
            } else if (inRange) {
              cls = 'bg-accent-soft text-accent';
            }

            return (
              <button
                key={iso}
                type="button"
                disabled={disabled}
                onClick={() => handlePick(iso)}
                title={isBooked ? 'Sedang dipinjam' : undefined}
                className={`flex h-9 items-center justify-center rounded-lg font-mono text-xs tabular-nums transition-colors ${cls}`}
              >
                {day}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-ink" aria-hidden="true" />
            <span>Dipilih</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded border border-sem-warn/30 bg-sem-warnSoft" aria-hidden="true" />
            <span>Sedang dipinjam</span>
          </span>
        </div>
      </div>
    </div>
  );
}
