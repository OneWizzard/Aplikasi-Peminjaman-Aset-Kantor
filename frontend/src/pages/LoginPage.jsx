import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AssetTag, StatusBadge } from '../components/Ui';
import { BrandMark } from '../components/Navbar';

const CATALOG_PREVIEW = [
  {
    code: 'LPT-001',
    name: 'Laptop ThinkPad X1 Carbon',
    category: 'Laptop',
    status: 'TERSEDIA',
    schedule: 'Siap dipakai',
  },
  {
    code: 'PRJ-001',
    name: 'Proyektor Epson EB-X51',
    category: 'Proyektor',
    status: 'DIPINJAM',
    schedule: '10 Jan – 12 Jan',
  },
  {
    code: 'KMR-001',
    name: 'Kamera Sony A7 III',
    category: 'Kamera',
    status: 'TERSEDIA',
    schedule: 'Siap dipakai',
  },
  {
    code: 'AUD-001',
    name: 'Microphone Rode Wireless Go II',
    category: 'Audio',
    status: 'DIPINJAM',
    schedule: '14 Jan – 15 Jan',
  },
];

const DEMO_ACCOUNTS = [
  { username: 'admin', password: 'admin123', label: 'Admin — Administrator' },
  { username: 'user1', password: 'user123', label: 'User 1 — Anindita' },
  { username: 'user2', password: 'user123', label: 'User 2 — Freyana' },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/user'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Username dan password wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(username.trim(), password);
      navigate(loggedInUser.role === 'ADMIN' ? '/admin' : '/user', { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk, periksa kembali username dan password');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectDemo(e) {
    const account = DEMO_ACCOUNTS.find((a) => a.username === e.target.value);
    if (!account) return;
    setUsername(account.username);
    setPassword(account.password);
    setError('');
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-12">
      {/* Panel kiri: konteks produk & pratinjau katalog inventaris */}
      <section className="flex flex-col justify-between gap-10 border-b border-line bg-canvas p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-16">
        <div className="flex items-center gap-2">
          <BrandMark className="text-ink" />
          <span className="text-[15px] font-semibold text-ink">Peminjaman Aset</span>
        </div>

        <div className="max-w-xl space-y-8">
          <div className="space-y-4">
            <h1 className="max-w-lg text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl">
              Inventaris perangkat kantor dalam satu buku log
            </h1>
            <p className="max-w-md text-sm leading-6 text-ink-secondary">
              Ajukan peminjaman laptop, proyektor, atau kamera sesuai jadwal kosong. Admin General
              Affairs meninjau permintaan dan mencatat pengembalian unit di tempat yang sama.
            </p>
          </div>

          {/* Visual moment: cuplikan katalog inventaris dengan tag kode aset */}
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-line bg-raised/60 px-6 py-3">
              <span className="text-xs font-medium text-ink-secondary">Contoh katalog unit</span>
              <span className="font-mono text-xs text-ink-muted tabular-nums">4 unit ditampilkan</span>
            </div>
            <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-line bg-canvas/60 px-6 py-2 text-xs font-medium text-ink-muted">
              <span className="w-20">Kode</span>
              <span>Perangkat</span>
              <span className="text-right">Status</span>
            </div>
            <ul className="divide-y divide-line">
              {CATALOG_PREVIEW.map((item) => (
                <li
                  key={item.code}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-3"
                >
                  <AssetTag code={item.code} className="w-20 justify-center" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-muted">{item.category}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge type="asset" status={item.status} />
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      {item.schedule}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-ink-muted">
          Pengajuan karyawan · Persetujuan admin GA · Pelacakan pengembalian
        </p>
      </section>

      {/* Panel kanan: formulir login */}
      <section className="flex items-center justify-center bg-surface p-6 sm:p-10 lg:col-span-5 lg:p-12">
        <div className="animate-fade-up w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-normal tracking-[-0.015em] text-ink">Masuk ke akun</h2>
            <p className="mt-2 text-sm text-ink-muted">Gunakan username dan password kantor</p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-sem-danger/20 bg-sem-dangerSoft px-4 py-3 text-sm text-sem-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-2 block text-xs font-medium text-ink-secondary">
                Username
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-xs font-medium text-ink-secondary">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink/30"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="h-10 w-full rounded-lg bg-ink text-sm font-medium text-surface transition-[background-color,transform] duration-150 hover:bg-ink/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Memproses' : 'Masuk'}
              </button>
            </div>
          </form>

          <div className="mt-8 border-t border-line pt-6">
            <label htmlFor="demo-account" className="mb-2 block text-xs font-medium text-ink-muted">
              Akun demo
            </label>
            <select
              id="demo-account"
              value={DEMO_ACCOUNTS.some((a) => a.username === username) ? username : ''}
              onChange={handleSelectDemo}
              className="h-10 w-full rounded-lg border border-line-strong bg-canvas px-3 text-sm text-ink transition-colors hover:border-ink/30"
            >
              <option value="">Pilih akun demo</option>
              {DEMO_ACCOUNTS.map((a) => (
                <option key={a.username} value={a.username}>
                  {a.label}
                </option>
              ))}
            </select>
            <p className="mt-3 font-mono text-xs text-ink-muted">
              admin/admin123 · user1/user123 · user2/user123
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
