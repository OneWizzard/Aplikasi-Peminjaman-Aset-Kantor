import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { AssetTag, Banner, StatusBadge } from '../components/Ui';
import { Modal } from '../components/Modal';
import { Navbar } from '../components/Navbar';
import { formatDate, hasDateOverlap } from '../utils/format';

export function UserPage() {
  const [assets, setAssets] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const [selectedAsset, setSelectedAsset] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [assetsData, loansData] = await Promise.all([
        apiRequest('/api/user/assets'),
        apiRequest('/api/user/loans'),
      ]);
      setAssets(assetsData || []);
      setLoans(loansData || []);
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Gagal memuat data' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function showSuccess(message) {
    setBanner({ type: 'success', message });
    setTimeout(() => {
      setBanner((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }

  const categories = useMemo(() => {
    const unique = new Set(assets.map((a) => a.category));
    return ['ALL', ...Array.from(unique)];
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      const matchCat = selectedCategory === 'ALL' || a.category === selectedCategory;
      const matchSearch =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [assets, search, selectedCategory]);

  function openBorrowModal(asset) {
    setSelectedAsset(asset);
    setStartDate('');
    setEndDate('');
    setPurpose('');
    setFormError('');
  }

  async function handleSubmitLoan(e) {
    e.preventDefault();
    if (!selectedAsset) return;
    setFormError('');

    if (!startDate || !endDate || !purpose.trim()) {
      setFormError('Tanggal pinjam, tanggal kembali, dan keperluan wajib diisi');
      return;
    }

    if (endDate < startDate) {
      setFormError('Tanggal kembali tidak boleh lebih awal dari tanggal pinjam');
      return;
    }

    if (purpose.trim().length < 3) {
      setFormError('Keperluan minimal 3 karakter');
      return;
    }

    const conflict = hasDateOverlap(startDate, endDate, selectedAsset.activeBookings);
    if (conflict) {
      setFormError(
        `Aset sudah dipinjam pada ${formatDate(conflict.startDate)} – ${formatDate(
          conflict.endDate
        )}, silakan pilih tanggal lain`
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/user/loans', {
        method: 'POST',
        body: JSON.stringify({
          assetId: selectedAsset.id,
          startDate,
          endDate,
          purpose: purpose.trim(),
        }),
      });
      setSelectedAsset(null);
      showSuccess('Pengajuan terkirim dan menunggu persetujuan admin');
      await loadData();
    } catch (err) {
      if (err.errors) {
        setFormError(Object.values(err.errors).join(', '));
      } else {
        setFormError(err.message || 'Gagal mengajukan peminjaman');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="animate-fade-up mx-auto max-w-[1440px] space-y-8 px-6 py-8">
        {/* Page Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] font-normal leading-[1.15] tracking-[-0.015em] text-ink">
              Katalog Aset
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Pilih perangkat kantor dan ajukan rentang tanggal pemakaian
            </p>
          </div>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {assets.length} unit tersedia untuk diajukan
          </span>
        </div>

        <Banner banner={banner} onClose={() => setBanner(null)} />

        {/* Bagian 1: Daftar Aset yang Tersedia */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1 rounded-lg bg-raised p-1">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-8 rounded-md px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-surface text-ink shadow-card'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {cat === 'ALL' ? 'Semua' : cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode atau nama"
                className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted shadow-card">
              Memuat katalog aset
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-muted shadow-card">
              Tidak ada aset yang cocok dengan filter
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredAssets.map((asset) => {
                const hasBookings = asset.activeBookings?.length > 0;
                return (
                  <article
                    key={asset.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card transition-colors hover:border-line-strong"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <AssetTag code={asset.assetCode} />
                        <StatusBadge type="asset" status={asset.status} />
                      </div>

                      <div>
                        <h3 className="text-[15px] font-medium text-ink">{asset.name}</h3>
                        <p className="mt-1 text-xs text-ink-muted">{asset.category}</p>
                      </div>

                      {hasBookings && (
                        <div className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs">
                          <p className="font-medium text-ink-secondary">Jadwal terpakai</p>
                          <ul className="mt-1 space-y-1 font-mono text-ink-muted tabular-nums">
                            {asset.activeBookings.map((b, i) => (
                              <li key={i}>
                                {formatDate(b.startDate)} – {formatDate(b.endDate)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="text-xs text-ink-muted">
                        {hasBookings ? 'Cek tanggal kosong' : 'Siap diajukan'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openBorrowModal(asset)}
                        className="h-8 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-surface active:scale-[0.98]"
                      >
                        Ajukan
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bagian 2: Riwayat dan Status Pengajuan Milik Sendiri */}
        <section className="space-y-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-lg font-medium text-ink">Riwayat pengajuan saya</h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {loans.length} baris
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line text-left text-sm">
                <thead className="bg-raised/60 text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3 font-medium">Aset</th>
                    <th className="px-6 py-3 font-medium">Tanggal pinjam</th>
                    <th className="px-6 py-3 font-medium">Tanggal kembali</th>
                    <th className="px-6 py-3 font-medium">Keperluan</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Catatan admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Memuat riwayat pengajuan
                      </td>
                    </tr>
                  ) : loans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Belum ada pengajuan peminjaman
                      </td>
                    </tr>
                  ) : (
                    loans.map((loan) => (
                      <tr key={loan.id} className="transition-colors hover:bg-canvas/70">
                        <td className="px-6 py-3">
                          <p className="text-sm font-medium text-ink">{loan.assetName}</p>
                          <div className="mt-1">
                            <AssetTag code={loan.assetCode} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-mono text-xs text-ink-secondary tabular-nums">
                          {formatDate(loan.startDate)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-mono text-xs text-ink-secondary tabular-nums">
                          {formatDate(loan.endDate)}
                        </td>
                        <td className="max-w-xs px-6 py-3 text-sm text-ink-secondary">
                          {loan.purpose}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3">
                          <StatusBadge type="loan" status={loan.status} />
                        </td>
                        <td className="max-w-xs px-6 py-3 text-sm text-ink-secondary">
                          {loan.adminNote || <span className="text-ink-muted">—</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Modal Ajukan Peminjaman */}
      <Modal
        open={Boolean(selectedAsset)}
        title="Ajukan peminjaman"
        tag={selectedAsset?.assetCode}
        subtitle={selectedAsset?.name}
        onClose={() => setSelectedAsset(null)}
      >
        <form onSubmit={handleSubmitLoan} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {formError}
            </div>
          )}

          {selectedAsset?.activeBookings?.length > 0 && (
            <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-xs">
              <p className="font-medium text-ink-secondary">Tanggal sudah terpakai</p>
              <ul className="mt-1 space-y-1 font-mono text-ink-muted tabular-nums">
                {selectedAsset.activeBookings.map((b, i) => (
                  <li key={i}>
                    {formatDate(b.startDate)} – {formatDate(b.endDate)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium text-ink-secondary">
                Tanggal pinjam
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm text-ink transition-colors hover:border-ink/30"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-ink-secondary">
                Tanggal kembali
              </label>
              <input
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm text-ink transition-colors hover:border-ink/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-ink-secondary">Keperluan</label>
            <textarea
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Presentasi proyek di ruang rapat utama"
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedAsset(null)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-ink px-4 text-xs font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Mengirim' : 'Kirim pengajuan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
