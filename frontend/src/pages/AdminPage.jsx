import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { AssetTag, Banner, StatusBadge } from '../components/Ui';
import { Modal } from '../components/Modal';
import { Navbar } from '../components/Navbar';
import { formatDate } from '../utils/format';

const EMPTY_ASSET_FORM = {
  name: '',
  assetCode: '',
  category: '',
  status: 'TERSEDIA',
};

const LOAN_FILTERS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'MENUNGGU', label: 'Menunggu' },
  { value: 'DISETUJUI', label: 'Disetujui' },
  { value: 'DITOLAK', label: 'Ditolak' },
  { value: 'DIKEMBALIKAN', label: 'Dikembalikan' },
];

export function AdminPage() {
  const [assets, setAssets] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [assetSearch, setAssetSearch] = useState('');
  const [loanFilter, setLoanFilter] = useState('ALL');

  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState(EMPTY_ASSET_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loanAction, setLoanAction] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [returnTarget, setReturnTarget] = useState(null);

  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [assetsData, loansData] = await Promise.all([
        apiRequest('/api/admin/assets'),
        apiRequest('/api/admin/loans'),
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

  const stats = useMemo(() => {
    const total = assets.length;
    const available = assets.filter((a) => a.status === 'TERSEDIA').length;
    const borrowed = assets.filter((a) => a.status === 'DIPINJAM').length;
    const unavailable = assets.filter((a) => a.status === 'TIDAK_TERSEDIA').length;
    const pending = loans.filter((l) => l.status === 'MENUNGGU').length;
    return { total, available, borrowed, unavailable, pending };
  }, [assets, loans]);

  const loanCounts = useMemo(() => {
    const counts = { ALL: loans.length, MENUNGGU: 0, DISETUJUI: 0, DITOLAK: 0, DIKEMBALIKAN: 0 };
    for (const loan of loans) {
      if (counts[loan.status] !== undefined) {
        counts[loan.status] += 1;
      }
    }
    return counts;
  }, [loans]);

  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [assets, assetSearch]);

  const filteredLoans = useMemo(() => {
    if (loanFilter === 'ALL') return loans;
    return loans.filter((l) => l.status === loanFilter);
  }, [loans, loanFilter]);

  async function runModalAction(action, fallbackError) {
    setModalError('');
    setSubmitting(true);
    try {
      const message = await action();
      showSuccess(message);
      await loadData();
    } catch (err) {
      setModalError(err.errors ? Object.values(err.errors).join(', ') : err.message || fallbackError);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateAsset() {
    setEditingAsset(null);
    setAssetForm(EMPTY_ASSET_FORM);
    setModalError('');
    setAssetModalOpen(true);
  }

  function openEditAsset(asset) {
    setEditingAsset(asset);
    setAssetForm({
      name: asset.name,
      assetCode: asset.assetCode,
      category: asset.category,
      status: asset.status,
    });
    setModalError('');
    setAssetModalOpen(true);
  }

  function handleSaveAsset(e) {
    e.preventDefault();
    const name = assetForm.name.trim();
    const assetCode = assetForm.assetCode.trim();
    const category = assetForm.category.trim();
    if (!name || !assetCode || !category || !assetForm.status) {
      setModalError('Semua field wajib diisi');
      return;
    }

    runModalAction(async () => {
      const payload = { name, assetCode, category, status: assetForm.status };
      await apiRequest(editingAsset ? `/api/admin/assets/${editingAsset.id}` : '/api/admin/assets', {
        method: editingAsset ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setAssetModalOpen(false);
      return editingAsset ? 'Data aset diperbarui' : 'Aset baru ditambahkan';
    }, 'Gagal menyimpan aset');
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    runModalAction(async () => {
      await apiRequest(`/api/admin/assets/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      return 'Aset dihapus';
    }, 'Gagal menghapus aset');
  }

  function openLoanAction(type, loan) {
    setLoanAction({ type, loan });
    setAdminNote('');
    setModalError('');
  }

  function handleSubmitLoanAction(e) {
    e.preventDefault();
    if (!loanAction) return;
    if (loanAction.type === 'reject' && !adminNote.trim()) {
      setModalError('Catatan alasan penolakan wajib diisi');
      return;
    }

    runModalAction(async () => {
      const verb = loanAction.type === 'approve' ? 'approve' : 'reject';
      await apiRequest(`/api/admin/loans/${loanAction.loan.id}/${verb}`, {
        method: 'PUT',
        body: JSON.stringify({ adminNote: adminNote.trim() }),
      });
      setLoanAction(null);
      return verb === 'approve' ? 'Pengajuan disetujui' : 'Pengajuan ditolak';
    }, 'Gagal memproses pengajuan');
  }

  function handleConfirmReturn() {
    if (!returnTarget) return;
    runModalAction(async () => {
      await apiRequest(`/api/admin/loans/${returnTarget.id}/return`, { method: 'PUT' });
      setReturnTarget(null);
      return 'Aset ditandai dikembalikan';
    }, 'Gagal menandai pengembalian');
  }

  const pct = (value) => (stats.total > 0 ? `${(value / stats.total) * 100}%` : '0%');

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="animate-fade-up mx-auto max-w-[1440px] space-y-8 px-6 py-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] font-normal leading-[1.15] tracking-[-0.015em] text-ink">
              Inventaris &amp; Pengajuan
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Kelola ketersediaan unit kantor dan tinjau pengajuan karyawan
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateAsset}
            className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-lg bg-ink px-4 text-sm font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] sm:self-auto"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>Tambah aset</span>
          </button>
        </div>

        <Banner banner={banner} onClose={() => setBanner(null)} />

        {/* Strip Ringkasan + Bar Proporsi Status Aset */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
            <div className="bg-surface p-6">
              <p className="text-xs text-ink-muted">Total aset</p>
              <p className="mt-3 text-[28px] font-medium leading-none text-ink tabular-nums">
                {stats.total}
              </p>
              <p className="mt-2 text-xs text-ink-muted">Seluruh unit terdaftar</p>
            </div>

            <div className="bg-surface p-6">
              <p className="text-xs text-ink-muted">Tersedia</p>
              <p className="mt-3 text-[28px] font-medium leading-none text-ink tabular-nums">
                {stats.available}
              </p>
              <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">
                dari {stats.total} unit
              </p>
            </div>

            <div className="bg-surface p-6">
              <p className="text-xs text-ink-muted">Sedang dipinjam</p>
              <p className="mt-3 text-[28px] font-medium leading-none text-ink tabular-nums">
                {stats.borrowed}
              </p>
              <p className="mt-2 font-mono text-xs text-ink-muted tabular-nums">
                {stats.unavailable} tidak tersedia
              </p>
            </div>

            <div className="bg-surface p-6">
              <p className="text-xs text-ink-muted">Menunggu persetujuan</p>
              <p
                className={`mt-3 text-[28px] font-medium leading-none tabular-nums ${
                  stats.pending > 0 ? 'text-accent' : 'text-ink'
                }`}
              >
                {stats.pending}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {stats.pending > 0 ? 'Perlu ditinjau' : 'Semua sudah ditinjau'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line bg-canvas/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-raised sm:max-w-md">
              <div
                className="bg-accent transition-[transform,opacity] duration-300"
                style={{ width: pct(stats.available) }}
                title={`Tersedia: ${stats.available}`}
              />
              <div
                className="bg-sem-warn transition-[transform,opacity] duration-300"
                style={{ width: pct(stats.borrowed) }}
                title={`Dipinjam: ${stats.borrowed}`}
              />
              <div
                className="bg-ink/20 transition-[transform,opacity] duration-300"
                style={{ width: pct(stats.unavailable) }}
                title={`Tidak tersedia: ${stats.unavailable}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span>Tersedia</span>
                <span className="font-mono text-ink-muted tabular-nums">{stats.available}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-sem-warn" aria-hidden="true" />
                <span>Dipinjam</span>
                <span className="font-mono text-ink-muted tabular-nums">{stats.borrowed}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-ink/20" aria-hidden="true" />
                <span>Tidak tersedia</span>
                <span className="font-mono text-ink-muted tabular-nums">{stats.unavailable}</span>
              </span>
            </div>
          </div>
        </section>

        {/* Bagian 1: Tabel Aset Kantor */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg font-medium text-ink">Daftar aset</h2>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {filteredAssets.length} unit
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Cari kode atau nama"
                className="h-9 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line text-left text-sm">
                <thead className="bg-raised/60 text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3 font-medium">Kode</th>
                    <th className="px-6 py-3 font-medium">Nama aset</th>
                    <th className="px-6 py-3 font-medium">Kategori</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Jadwal dipinjam</th>
                    <th className="px-6 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Memuat data aset
                      </td>
                    </tr>
                  ) : filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Tidak ada aset yang cocok
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => (
                      <tr key={asset.id} className="transition-colors hover:bg-canvas/70">
                        <td className="whitespace-nowrap px-6 py-3">
                          <AssetTag code={asset.assetCode} />
                        </td>
                        <td className="px-6 py-3 font-medium text-ink">{asset.name}</td>
                        <td className="px-6 py-3 text-sm text-ink-secondary">{asset.category}</td>
                        <td className="whitespace-nowrap px-6 py-3">
                          <StatusBadge type="asset" status={asset.status} />
                        </td>
                        <td className="px-6 py-3">
                          {asset.activeBookings?.length > 0 ? (
                            <div className="space-y-1">
                              {asset.activeBookings.map((b, i) => (
                                <div
                                  key={i}
                                  className="whitespace-nowrap font-mono text-xs text-ink-secondary tabular-nums"
                                >
                                  {formatDate(b.startDate)} – {formatDate(b.endDate)}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditAsset(asset)}
                              className="h-8 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-raised active:scale-[0.98]"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setDeleteTarget(asset);
                              }}
                              className="h-8 rounded-lg px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-sem-dangerSoft hover:text-sem-danger active:scale-[0.98]"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Bagian 2: Tabel Semua Pengajuan Peminjaman */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg font-medium text-ink">Pengajuan peminjaman</h2>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {filteredLoans.length} baris
              </span>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg bg-raised p-1">
              {LOAN_FILTERS.map((f) => {
                const active = loanFilter === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setLoanFilter(f.value)}
                    className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-surface text-ink shadow-card'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-ink-muted' : 'text-ink-muted/80'
                      }`}
                    >
                      {loanCounts[f.value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line text-left text-sm">
                <thead className="bg-raised/60 text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3 font-medium">Peminjam</th>
                    <th className="px-6 py-3 font-medium">Aset</th>
                    <th className="px-6 py-3 font-medium">Rentang tanggal</th>
                    <th className="px-6 py-3 font-medium">Keperluan</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Catatan admin</th>
                    <th className="px-6 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Memuat pengajuan peminjaman
                      </td>
                    </tr>
                  ) : filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-sm text-ink-muted">
                        Belum ada pengajuan pada filter ini
                      </td>
                    </tr>
                  ) : (
                    filteredLoans.map((loan) => (
                      <tr key={loan.id} className="transition-colors hover:bg-canvas/70">
                        <td className="whitespace-nowrap px-6 py-3">
                          <p className="text-sm font-medium text-ink">{loan.borrowerName}</p>
                          <p className="font-mono text-xs text-ink-muted">
                            @{loan.borrowerUsername}
                          </p>
                        </td>
                        <td className="px-6 py-3">
                          <p className="text-sm font-medium text-ink">{loan.assetName}</p>
                          <div className="mt-1">
                            <AssetTag code={loan.assetCode} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-mono text-xs text-ink-secondary tabular-nums">
                          <div>{formatDate(loan.startDate)}</div>
                          <div className="text-ink-muted">s/d {formatDate(loan.endDate)}</div>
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
                        <td className="whitespace-nowrap px-6 py-3 text-right">
                          {loan.status === 'MENUNGGU' && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openLoanAction('approve', loan)}
                                className="h-8 rounded-lg border border-accent/35 bg-accent-soft px-3 text-xs font-medium text-accent transition-[background-color,border-color,color,transform] duration-150 hover:border-accent hover:bg-accent hover:text-surface active:scale-[0.98]"
                              >
                                Setujui
                              </button>
                              <button
                                type="button"
                                onClick={() => openLoanAction('reject', loan)}
                                className="h-8 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-sem-danger/30 hover:bg-sem-dangerSoft hover:text-sem-danger active:scale-[0.98]"
                              >
                                Tolak
                              </button>
                            </div>
                          )}
                          {loan.status === 'DISETUJUI' && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalError('');
                                setReturnTarget(loan);
                              }}
                              className="h-8 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-raised active:scale-[0.98]"
                            >
                              Tandai kembali
                            </button>
                          )}
                          {(loan.status === 'DITOLAK' || loan.status === 'DIKEMBALIKAN') && (
                            <span className="text-xs text-ink-muted">Selesai</span>
                          )}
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

      {/* Modal Tambah / Ubah Aset */}
      <Modal
        open={assetModalOpen}
        title={editingAsset ? 'Ubah data aset' : 'Tambah aset'}
        tag={editingAsset?.assetCode}
        subtitle="Isi detail unit inventaris kantor"
        onClose={() => setAssetModalOpen(false)}
      >
        <form onSubmit={handleSaveAsset} className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {modalError}
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-medium text-ink-secondary">Nama aset</label>
            <input
              type="text"
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
              placeholder="Contoh: Laptop Dell Latitude 5440"
              className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium text-ink-secondary">Kode aset</label>
              <input
                type="text"
                value={assetForm.assetCode}
                onChange={(e) => setAssetForm({ ...assetForm, assetCode: e.target.value })}
                placeholder="LPT-003"
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-ink-secondary">Kategori</label>
              <input
                type="text"
                value={assetForm.category}
                onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })}
                placeholder="Laptop, Proyektor, Kamera"
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-ink-secondary">
              Status ketersediaan
            </label>
            <select
              value={assetForm.status}
              onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink transition-colors hover:border-ink/30"
            >
              <option value="TERSEDIA">Tersedia</option>
              <option value="DIPINJAM">Dipinjam</option>
              <option value="TIDAK_TERSEDIA">Tidak tersedia</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssetModalOpen(false)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-ink px-4 text-xs font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Menyimpan' : editingAsset ? 'Simpan perubahan' : 'Tambah aset'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Aset */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Hapus aset"
        tag={deleteTarget?.assetCode}
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {modalError}
            </div>
          )}
          <p className="text-sm leading-6 text-ink-secondary">
            Hapus unit <span className="font-medium text-ink">{deleteTarget?.name}</span> dari
            daftar inventaris? Riwayat peminjaman yang sudah selesai tetap tersimpan.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={submitting}
              className="h-9 rounded-lg bg-sem-danger px-4 text-xs font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-sem-danger/90 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Menghapus' : 'Hapus aset'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Setujui / Tolak Pengajuan */}
      <Modal
        open={Boolean(loanAction)}
        title={loanAction?.type === 'approve' ? 'Setujui pengajuan' : 'Tolak pengajuan'}
        tag={loanAction?.loan.assetCode}
        subtitle={
          loanAction
            ? `${loanAction.loan.borrowerName} · ${loanAction.loan.assetName} · ${formatDate(
                loanAction.loan.startDate
              )} – ${formatDate(loanAction.loan.endDate)}`
            : ''
        }
        onClose={() => setLoanAction(null)}
      >
        <form onSubmit={handleSubmitLoanAction} className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {modalError}
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-medium text-ink-secondary">
              Catatan admin{' '}
              <span className={loanAction?.type === 'reject' ? 'text-sem-danger' : 'text-ink-muted'}>
                {loanAction?.type === 'reject' ? '(wajib)' : '(opsional)'}
              </span>
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder={
                loanAction?.type === 'approve'
                  ? 'Ambil unit di ruang GA lantai 2'
                  : 'Aset sedang dijadwalkan perawatan'
              }
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLoanAction(null)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`h-9 rounded-lg px-4 text-xs font-medium text-surface transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-60 ${
                loanAction?.type === 'approve'
                  ? 'bg-accent hover:bg-accent-hover'
                  : 'bg-sem-danger hover:bg-sem-danger/90'
              }`}
            >
              {submitting
                ? 'Memproses'
                : loanAction?.type === 'approve'
                ? 'Setujui'
                : 'Tolak'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Pengembalian */}
      <Modal
        open={Boolean(returnTarget)}
        title="Tandai pengembalian"
        tag={returnTarget?.assetCode}
        onClose={() => setReturnTarget(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {modalError}
            </div>
          )}
          <p className="text-sm leading-6 text-ink-secondary">
            Konfirmasi bahwa <span className="font-medium text-ink">{returnTarget?.assetName}</span>{' '}
            dari <span className="font-medium text-ink">{returnTarget?.borrowerName}</span> sudah
            dikembalikan ke inventaris.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-4 text-xs font-medium text-ink-secondary transition-colors hover:bg-raised hover:text-ink"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmReturn}
              disabled={submitting}
              className="h-9 rounded-lg bg-ink px-4 text-xs font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? 'Memproses' : 'Konfirmasi kembali'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
