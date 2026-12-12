import { ChangeEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Database,
  Info,
  Palette,
  Printer,
  ReceiptText,
  Shield,
  Store,
  Sun,
  Moon,
  Monitor,
  CreditCard,
  Download,
  Upload,
  Trash2,
  Check,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AppFontSize,
  AppTheme,
  PaymentMethod,
  useAppSettings,
} from './appSettings';
import {
  clearApplicationData,
  createBackup,
  downloadBackup,
  exportProductsCsv,
  exportTransactionsCsv,
  restoreBackup,
} from './dataManagement';
import './Pengaturan.css';

const sections = [
  { id: 'tampilan', title: 'Tampilan Aplikasi', description: 'Tema dan ukuran teks', icon: Palette },
  { id: 'toko', title: 'Informasi Toko', description: 'Nama, alamat, kontak, dan logo', icon: Store },
  { id: 'transaksi', title: 'Pengaturan Transaksi', description: 'Metode pembayaran dan konfirmasi', icon: CreditCard },
  { id: 'struk', title: 'Struk dan Printer', description: 'Informasi kompatibilitas cetak', icon: Printer },
  { id: 'data', title: 'Data dan Penyimpanan', description: 'Backup, export, import, dan hapus data', icon: Database },
  { id: 'keamanan', title: 'Keamanan', description: 'PIN, akses pengguna, dan konfirmasi hapus', icon: Shield },
  { id: 'tentang', title: 'Tentang Aplikasi', description: 'Nama, versi, dan informasi pengembang', icon: Info },
];

const paymentOptions: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer' },
];

const themeOptions: { value: AppTheme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Ikuti perangkat', icon: Monitor },
];

function SettingsRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="settings-toggle-row">
      <span>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={event => onChange(event.target.checked)}
      />
    </label>
  );
}

function AppearanceSettings() {
  const theme = useAppSettings(state => state.theme);
  const fontSize = useAppSettings(state => state.fontSize);
  const setTheme = useAppSettings(state => state.setTheme);
  const setFontSize = useAppSettings(state => state.setFontSize);

  return (
    <>
      <section className="settings-panel">
        <h2>Tema aplikasi</h2>
        <div className="settings-choice-grid">
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              className={`settings-choice${theme === value ? ' selected' : ''}`}
              onClick={() => setTheme(value)}
            >
              <Icon size={22} aria-hidden="true" />
              <span>{label}</span>
              {theme === value && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-panel">
        <label className="settings-field">
          <span>Ukuran teks</span>
          <select
            value={fontSize}
            onChange={event => setFontSize(event.target.value as AppFontSize)}
          >
            <option value="small">Kecil</option>
            <option value="medium">Sedang</option>
            <option value="large">Besar</option>
          </select>
        </label>
        <p className="settings-note">Ukuran teks langsung diterapkan dan tersimpan di perangkat ini.</p>
      </section>
    </>
  );
}

function StoreSettings() {
  const storeName = useAppSettings(state => state.storeName);
  const storeAddress = useAppSettings(state => state.storeAddress);
  const storePhone = useAppSettings(state => state.storePhone);
  const storeLogo = useAppSettings(state => state.storeLogo);
  const setStoreInfo = useAppSettings(state => state.setStoreInfo);
  const [logoError, setLogoError] = useState('');
  const logoInput = useRef<HTMLInputElement>(null);

  const handleLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setLogoError('');
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      setLogoError('Gunakan gambar PNG, JPG, GIF, WEBP, atau SVG.');
      return;
    }
    if (file.size > 200 * 1024) {
      setLogoError('Ukuran logo maksimal 200 KB agar penyimpanan browser tidak penuh.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setLogoError('Logo gagal dibaca. Coba pilih file lain.');
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setStoreInfo({ storeLogo: reader.result });
      } else {
        setLogoError('Format file logo tidak dapat dibaca.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="settings-panel">
      <label className="settings-field">
        <span>Nama toko</span>
        <input
          value={storeName}
          maxLength={80}
          onChange={event => setStoreInfo({ storeName: event.target.value })}
          placeholder="Nama toko"
        />
      </label>
      <label className="settings-field">
        <span>Alamat toko</span>
        <textarea
          value={storeAddress}
          maxLength={240}
          rows={3}
          onChange={event => setStoreInfo({ storeAddress: event.target.value })}
          placeholder="Alamat toko"
        />
      </label>
      <label className="settings-field">
        <span>Nomor telepon</span>
        <input
          type="tel"
          value={storePhone}
          maxLength={30}
          onChange={event => setStoreInfo({ storePhone: event.target.value })}
          placeholder="Nomor telepon toko"
        />
      </label>
      <div className="settings-logo-row">
        {storeLogo
          ? <img src={storeLogo} alt="Logo toko" className="settings-logo-preview" />
          : <div className="settings-logo-placeholder"><Store size={24} /></div>}
        <div>
          <strong>Logo toko</strong>
          <p className="settings-note">Gambar disimpan di browser ini, maksimal 200 KB.</p>
          <input
            ref={logoInput}
            className="settings-file-input"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
            onChange={handleLogo}
          />
          <button type="button" className="settings-secondary-button" onClick={() => logoInput.current?.click()}>
            Pilih gambar
          </button>
          {storeLogo && (
            <button type="button" className="settings-text-button" onClick={() => setStoreInfo({ storeLogo: '' })}>
              Hapus logo
            </button>
          )}
        </div>
      </div>
      {logoError && <p className="settings-error" role="alert">{logoError}</p>}
      <p className="settings-note">Informasi ini tersimpan lokal. Template struk belum tersedia sehingga belum dicetak.</p>
    </section>
  );
}

function TransactionSettings() {
  const enabledPaymentMethods = useAppSettings(state => state.enabledPaymentMethods);
  const setEnabledPaymentMethods = useAppSettings(state => state.setEnabledPaymentMethods);
  const confirmBeforeSale = useAppSettings(state => state.confirmBeforeSale);
  const setConfirmBeforeSale = useAppSettings(state => state.setConfirmBeforeSale);
  const [methodError, setMethodError] = useState('');

  const toggleMethod = (method: PaymentMethod, enabled: boolean) => {
    setMethodError('');
    if (!enabled && enabledPaymentMethods.length === 1) {
      setMethodError('Minimal satu metode pembayaran harus tetap aktif.');
      return;
    }
    setEnabledPaymentMethods(enabled
      ? [...enabledPaymentMethods, method]
      : enabledPaymentMethods.filter(item => item !== method));
  };

  return (
    <>
      <section className="settings-panel">
        <h2>Metode pembayaran</h2>
        {paymentOptions.map(({ value, label }) => (
          <SettingsRow
            key={value}
            label={label}
            checked={enabledPaymentMethods.includes(value)}
            onChange={enabled => toggleMethod(value, enabled)}
          />
        ))}
        {methodError && <p className="settings-error" role="alert">{methodError}</p>}
      </section>
      <section className="settings-panel">
        <SettingsRow
          label="Konfirmasi sebelum menyelesaikan transaksi"
          description="Tampilkan konfirmasi sebelum stok dan riwayat transaksi disimpan."
          checked={confirmBeforeSale}
          onChange={setConfirmBeforeSale}
        />
      </section>
      <section className="settings-panel settings-unavailable">
        <h2>Pajak</h2>
        <p>Pengaturan pajak belum tersedia. Perhitungan pajak memerlukan perubahan alur dan struktur transaksi agar nilai pada struk dan laporan tetap akurat.</p>
      </section>
    </>
  );
}

function ReceiptSettings() {
  return (
    <section className="settings-panel settings-unavailable">
      <div className="settings-status-icon"><Printer size={26} /></div>
      <h2>Integrasi struk dan printer belum tersedia</h2>
      <p>Aplikasi saat ini belum memiliki template struk atau alur cetak. Karena itu ukuran kertas, pemilihan printer, cetak otomatis, dan informasi struk belum ditampilkan sebagai kontrol aktif.</p>
      <p>Pengaturan ini dapat diaktifkan setelah dukungan cetak browser atau integrasi printer ditambahkan.</p>
    </section>
  );
}

function DataSettings() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const importInput = useRef<HTMLInputElement>(null);

  const runTask = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await task();
    } catch (taskError) {
      setError(taskError instanceof Error ? taskError.message : 'Operasi data gagal.');
    } finally {
      setBusy(false);
    }
  };

  const handleBackup = () => runTask(async () => {
    downloadBackup(await createBackup());
    setMessage('Backup berhasil dibuat. Simpan file tersebut di tempat yang aman.');
  });

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setError('Ukuran file backup maksimal 20 MB.');
      return;
    }
    if (!window.confirm('Restore akan mengganti produk, kategori, pengguna, transaksi, informasi toko, dan preferensi yang saat ini tersimpan. Lanjutkan?')) return;
    await runTask(async () => {
      await restoreBackup(await file.text());
      window.location.reload();
    });
  };

  const handleDelete = async () => {
    const confirmation = window.prompt('Tindakan ini menghapus produk, kategori, pengguna, transaksi, keranjang, dan pengaturan lokal. Ketik HAPUS SEMUA untuk melanjutkan.');
    if (confirmation !== 'HAPUS SEMUA') return;

    await runTask(async () => {
      await clearApplicationData();
      for (const key of ['pos_cart', 'pos_restock_cart', 'pos_display_settings', 'pos_cashier_grid_settings', 'pos_app_settings']) {
        localStorage.removeItem(key);
      }
      window.location.reload();
    });
  };

  return (
    <>
      <section className="settings-panel">
        <h2>Backup dan restore</h2>
        <p className="settings-note">Backup berisi produk, transaksi, kategori, pengguna, informasi toko, dan preferensi aplikasi. Restore akan mengganti data yang didukung pada perangkat ini.</p>
        <div className="settings-action-list">
          <button type="button" className="settings-action" disabled={busy} onClick={handleBackup}>
            <Download size={20} /><span>Buat backup JSON</span><ChevronRight size={18} />
          </button>
          <button type="button" className="settings-action" disabled={busy} onClick={() => importInput.current?.click()}>
            <Upload size={20} /><span>Import / restore backup JSON</span><ChevronRight size={18} />
          </button>
          <input
            ref={importInput}
            className="settings-file-input"
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
          />
        </div>
      </section>
      <section className="settings-panel">
        <h2>Export laporan</h2>
        <div className="settings-action-list">
          <button type="button" className="settings-action" disabled={busy} onClick={() => runTask(exportProductsCsv)}>
            <Download size={20} /><span>Export data produk (CSV)</span><ChevronRight size={18} />
          </button>
          <button type="button" className="settings-action" disabled={busy} onClick={() => runTask(exportTransactionsCsv)}>
            <Download size={20} /><span>Export riwayat transaksi (CSV)</span><ChevronRight size={18} />
          </button>
        </div>
      </section>
      <section className="settings-panel settings-danger-panel">
        <h2>Hapus seluruh data aplikasi</h2>
        <p className="settings-note">Data browser lokal tidak dapat dipulihkan kecuali kamu memiliki file backup.</p>
        <button type="button" className="settings-danger-button" disabled={busy} onClick={handleDelete}>
          <Trash2 size={18} /> Hapus seluruh data
        </button>
      </section>
      {message && <p className="settings-success" role="status">{message}</p>}
      {error && <p className="settings-error" role="alert">{error}</p>}
    </>
  );
}

function SecuritySettings() {
  return (
    <>
      <section className="settings-panel settings-unavailable">
        <div className="settings-status-icon"><Shield size={26} /></div>
        <h2>PIN dan akses pengguna belum tersedia</h2>
        <p>Aplikasi belum memiliki proses login atau verifikasi identitas. Menyimpan PIN tanpa mekanisme autentikasi yang aman tidak akan melindungi data, jadi kontrol PIN dan hak akses belum diaktifkan.</p>
      </section>
      <section className="settings-panel">
        <h2>Konfirmasi hapus data</h2>
        <p>Penghapusan selalu meminta frasa <strong>HAPUS SEMUA</strong> sebelum dijalankan. Konfirmasi keamanan ini wajib dan tidak dapat dinonaktifkan.</p>
      </section>
    </>
  );
}

function AboutSettings() {
  return (
    <section className="settings-panel settings-about">
      <div className="settings-status-icon"><ReceiptText size={28} /></div>
      <dl>
        <div><dt>Nama aplikasi</dt><dd>POS Sembako</dd></div>
        <div><dt>Versi</dt><dd>0.1.0</dd></div>
        <div><dt>Pengembang</dt><dd>Informasi pengembang belum dicantumkan dalam project.</dd></div>
      </dl>
    </section>
  );
}

const detailContent: Record<string, { title: string; description: string; content: () => JSX.Element }> = {
  tampilan: { title: 'Tampilan Aplikasi', description: 'Sesuaikan tampilan untuk kenyamananmu.', content: AppearanceSettings },
  toko: { title: 'Informasi Toko', description: 'Informasi tersimpan lokal di perangkat ini.', content: StoreSettings },
  transaksi: { title: 'Pengaturan Transaksi', description: 'Atur metode pembayaran dan konfirmasi transaksi.', content: TransactionSettings },
  struk: { title: 'Struk dan Printer', description: 'Status fitur cetak struk.', content: ReceiptSettings },
  data: { title: 'Data dan Penyimpanan', description: 'Kelola data pada browser ini.', content: DataSettings },
  keamanan: { title: 'Keamanan', description: 'Status perlindungan aplikasi.', content: SecuritySettings },
  tentang: { title: 'Tentang Aplikasi', description: 'Informasi aplikasi.', content: AboutSettings },
};

function SettingsHome() {
  return (
    <div className="scroll-area settings-content">
      <div className="settings-section-list">
        {sections.map(({ id, title, description, icon: Icon }) => (
          <Link className="settings-section-link" to={`/pengaturan/${id}`} key={id}>
            <span className="settings-section-icon"><Icon size={24} aria-hidden="true" /></span>
            <span className="settings-section-copy">
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
            <ChevronRight size={20} className="settings-section-chevron" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Pengaturan() {
  const { section } = useParams();
  const navigate = useNavigate();
  const detail = section ? detailContent[section] : undefined;

  if (!section || !detail) {
    return (
      <div className="page-container">
        <header className="header">
          <div>
            <h1 className="header-title">Pengaturan</h1>
            <p className="header-subtitle">Pusat konfigurasi aplikasi</p>
          </div>
        </header>
        <SettingsHome />
      </div>
    );
  }

  const Content = detail.content;
  return (
    <div className="page-container">
      <header className="header settings-detail-header">
        <button type="button" className="settings-back-button" onClick={() => navigate('/pengaturan')} aria-label="Kembali ke Pengaturan">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="header-title">{detail.title}</h1>
          <p className="header-subtitle">{detail.description}</p>
        </div>
      </header>
      <div className="scroll-area settings-content settings-detail-content">
        <Content />
      </div>
    </div>
  );
}
