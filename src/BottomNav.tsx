import { NavLink } from 'react-router-dom';
import './BottomNav.css';
import { LayoutDashboard, ShoppingBag, Package, History, ShoppingBasket, Settings } from 'lucide-react';

const items = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dasbor' },
  { to: '/', icon: ShoppingBag, label: 'Kasir' },
  { to: '/belanja', icon: ShoppingBasket, label: 'Belanja' }, // <--- Tambah ini
  { to: '/produk', icon: Package, label: 'Produk' },
  { to: '/riwayat', icon: History, label: 'Riwayat' },
  { to: '/pengaturan', icon: Settings, label: 'Pengaturan' },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <Icon size={22} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}