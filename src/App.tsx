import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import './App.css';
import { useAppSettings } from './appSettings';
import Kasir from './Kasir';
import Produk from './Produk';
import Riwayat from './Riwayat';
import Belanja from './Belanja'; // <--- Tambah ini
import Pengaturan from './Pengaturan';
import BottomNav from './BottomNav';
import PwaStatus from './PwaStatus';
import Dashboard from './Dashboard';
import './theme.css';

export default function App() {
  const theme = useAppSettings(state => state.theme);
  const fontSize = useAppSettings(state => state.fontSize);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.fontSize = fontSize;
  }, [theme, fontSize]);

  return (
    <div className="app-container">
      <PwaStatus />
      <main className="main-content">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/" element={<Kasir />} />
          <Route path="/belanja" element={<Belanja />} /> {/* <--- Tambah ini */}
          <Route path="/produk" element={<Produk />} />
          <Route path="/riwayat" element={<Riwayat />} />
          <Route path="/pengaturan" element={<Pengaturan />} />
          <Route path="/pengaturan/:section" element={<Pengaturan />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}