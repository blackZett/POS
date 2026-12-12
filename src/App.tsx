import { Routes, Route } from 'react-router-dom';
import './App.css';
import Kasir from './Kasir';
import Produk from './Produk';
import Riwayat from './Riwayat';
import Belanja from './Belanja'; // <--- Tambah ini
import BottomNav from './BottomNav';

export default function App() {
  return (
    <div className="app-container">
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Kasir />} />
          <Route path="/belanja" element={<Belanja />} /> {/* <--- Tambah ini */}
          <Route path="/produk" element={<Produk />} />
          <Route path="/riwayat" element={<Riwayat />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}