import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  History,
  ShoppingBasket,
  Settings,
  Menu,
  X,
  Store,
  ChevronRight,
} from 'lucide-react';
import './BottomNav.css';

const items = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', shortLabel: 'Dasbor' },
  { to: '/', icon: ShoppingBag, label: 'Kasir', shortLabel: 'Kasir' },
  { to: '/belanja', icon: ShoppingBasket, label: 'Belanja', shortLabel: 'Belanja' },
  { to: '/produk', icon: Package, label: 'Produk', shortLabel: 'Produk' },
  { to: '/riwayat', icon: History, label: 'Riwayat', shortLabel: 'Riwayat' },
  { to: '/pengaturan', icon: Settings, label: 'Pengaturan', shortLabel: 'Pengaturan' },
];

export default function BottomNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const navLinks = (drawer = false) => items.map(({ to, icon: Icon, label }) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      onClick={() => setDrawerOpen(false)}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}${drawer ? ' nav-item-drawer' : ''}`}
    >
      <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
      <span>{label}</span>
      {drawer && <ChevronRight className="drawer-chevron" size={16} aria-hidden="true" />}
    </NavLink>
  ));

  return (
    <>
      <header className="desktop-topbar">
        <div className="topbar-brand">
          <span className="brand-mark"><Store size={19} aria-hidden="true" /></span>
          <span><strong>POS Sembako</strong><small>Business workspace</small></span>
        </div>
        <div className="topbar-actions">
          <span className="topbar-status"><span /> Sistem lokal aktif</span>
          <button
            type="button"
            className="topbar-menu-button"
            aria-label="Buka menu navigasi"
            aria-expanded={drawerOpen}
            aria-controls="app-navigation-drawer"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={19} />
            <span>Menu</span>
          </button>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        {items.slice(0, 5).map(({ to, icon: Icon, shortLabel }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`nav-item nav-more-button${drawerOpen ? ' active' : ''}`}
          aria-label="Buka menu lainnya"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={20} strokeWidth={1.9} aria-hidden="true" />
          <span>Lainnya</span>
        </button>
      </nav>

      {drawerOpen && (
        <div className="navigation-overlay" onMouseDown={event => {
          if (event.target === event.currentTarget) setDrawerOpen(false);
        }}>
          <aside
            id="app-navigation-drawer"
            className="navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
          >
            <div className="drawer-header">
              <div className="topbar-brand">
                <span className="brand-mark"><Store size={19} aria-hidden="true" /></span>
                <span><strong>POS Sembako</strong><small>Menu aplikasi</small></span>
              </div>
              <button type="button" className="drawer-close" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <p className="drawer-section-label">WORKSPACE</p>
            <nav className="drawer-nav" aria-label="Semua halaman">{navLinks(true)}</nav>
            <div className="drawer-footer">
              <span className="drawer-footer-dot" />
              <span>Aplikasi siap digunakan</span>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
