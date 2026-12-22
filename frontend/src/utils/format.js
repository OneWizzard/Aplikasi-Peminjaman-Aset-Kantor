const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day} ${MONTHS_ID[monthIdx] || parts[1]} ${year}`;
}

export function hasDateOverlap(startA, endA, bookings = []) {
  if (!startA || !endA) return null;
  for (const range of bookings) {
    if (range.startDate <= endA && range.endDate >= startA) {
      return range;
    }
  }
  return null;
}

export const ASSET_STATUS_META = {
  TERSEDIA: {
    label: 'Tersedia',
    dotClass: 'bg-accent',
    textClass: 'text-accent',
  },
  DIPINJAM: {
    label: 'Dipinjam',
    dotClass: 'bg-sem-warn',
    textClass: 'text-sem-warn',
  },
  TIDAK_TERSEDIA: {
    label: 'Tidak tersedia',
    dotClass: 'bg-ink-muted',
    textClass: 'text-ink-muted',
  },
};

export const LOAN_STATUS_META = {
  MENUNGGU: {
    label: 'Menunggu',
    dotClass: 'bg-sem-warn',
    textClass: 'text-sem-warn',
  },
  DISETUJUI: {
    label: 'Disetujui',
    dotClass: 'bg-accent',
    textClass: 'text-accent',
  },
  DITOLAK: {
    label: 'Ditolak',
    dotClass: 'bg-sem-danger',
    textClass: 'text-sem-danger',
  },
  DIKEMBALIKAN: {
    label: 'Dikembalikan',
    dotClass: 'bg-ink-muted',
    textClass: 'text-ink-muted',
  },
};
