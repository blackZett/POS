import { useEffect, useState } from 'react';
import { Download, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import './PwaStatus.css';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function PwaStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const [serviceWorkerError, setServiceWorkerError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [isInstalled, setIsInstalled] = useState(
    window.matchMedia('(display-mode: standalone)').matches
  );
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError: error => {
      setServiceWorkerError(
        error instanceof Error ? error.message : 'Pendaftaran service worker gagal.'
      );
    },
  });

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine);
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const markInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    window.addEventListener('beforeinstallprompt', captureInstallPrompt);
    window.addEventListener('appinstalled', markInstalled);

    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('appinstalled', markInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstallHelp(value => !value);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      setShowInstallHelp(choice.outcome === 'dismissed');
      setInstallError(null);
    } catch (error) {
      setInstallPrompt(null);
      setInstallError(error instanceof Error ? error.message : 'Pemasangan aplikasi gagal.');
    }
  };

  const handleUpdate = async () => {
    setUpdateError(null);
    try {
      await updateServiceWorker(true);
    } catch (error) {
      setUpdateError(
        error instanceof Error ? error.message : 'Pembaruan aplikasi gagal.'
      );
    }
  };

  return (
    <section className="pwa-status" aria-label="Status aplikasi">
      <div className="pwa-status-row">
        <div
          className={`pwa-connection${isOnline ? ' is-online' : ' is-offline'}`}
          role="status"
          aria-live="polite"
        >
          {isOnline ? <Wifi size={16} aria-hidden="true" /> : <WifiOff size={16} aria-hidden="true" />}
          <span>{isOnline ? 'Online' : 'Offline — transaksi tetap tersimpan di perangkat'}</span>
        </div>

        {!isInstalled && (
          <button type="button" className="pwa-action" onClick={handleInstall}>
            <Download size={16} aria-hidden="true" />
            <span>{installPrompt ? 'Pasang aplikasi' : 'Cara pasang'}</span>
          </button>
        )}
      </div>

      {showInstallHelp && !isInstalled && (
        <p className="pwa-message" role="status">
          Gunakan menu browser dan pilih “Install app” atau “Tambahkan ke layar utama”.
          Di iPhone/iPad, buka menu Bagikan lalu pilih “Tambahkan ke Layar Utama”.
        </p>
      )}

      {installError && <p className="pwa-message" role="alert">{installError}</p>}

      {serviceWorkerError && (
        <p className="pwa-message" role="alert">
          Cache offline tidak dapat diaktifkan: {serviceWorkerError}
        </p>
      )}

      {updateError && <p className="pwa-message" role="alert">{updateError}</p>}

      {needRefresh && (
        <div className="pwa-update" role="status">
          <p>
            Pembaruan aplikasi tersedia. Selesaikan transaksi aktif sebelum memperbarui.
          </p>
          <button
            type="button"
            className="pwa-action pwa-update-action"
            onClick={handleUpdate}
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>Perbarui sekarang</span>
          </button>
        </div>
      )}
    </section>
  );
}
