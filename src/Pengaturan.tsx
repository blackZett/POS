import {
  Grid2X2,
  Grid3X3,
  LayoutGrid,
  List,
  Package,
  Settings,
} from 'lucide-react';
import {
  ProductListLayout,
  useDisplaySettings,
} from './displaySettings';
import './Pengaturan.css';

const layouts: {
  value: ProductListLayout;
  label: string;
  description: string;
  icon: typeof List;
}[] = [
  { value: 'name', label: 'Nama saja', description: 'Satu baris per produk', icon: List },
  { value: 2, label: '2 kolom', description: 'Nyaman dibaca', icon: Grid2X2 },
  { value: 4, label: '4 kolom', description: 'Lebih ringkas', icon: LayoutGrid },
  { value: 10, label: '10 kolom', description: 'Tampilan paling padat', icon: Grid3X3 },
];

export default function Pengaturan() {
  const productListLayout = useDisplaySettings(state => state.productListLayout);
  const setProductListLayout = useDisplaySettings(state => state.setProductListLayout);

  return (
    <div className="page-container">
      <header className="header">
        <div>
          <h1 className="header-title">Pengaturan</h1>
          <p className="header-subtitle">Atur tampilan aplikasi</p>
        </div>
      </header>

      <div className="scroll-area settings-content">
        <section className="settings-feature-card" aria-labelledby="product-layout-title">
          <div className="settings-feature-heading">
            <div className="settings-app-icon">
              <Package size={36} aria-hidden="true" />
            </div>
            <div>
              <h2 id="product-layout-title">Tampilan Produk</h2>
              <p>Pilih ukuran daftar produk yang nyaman untukmu.</p>
            </div>
          </div>

          <div className="settings-layout-options" role="radiogroup" aria-label="Kepadatan daftar produk">
            {layouts.map(({ value, label, description, icon: Icon }) => {
              const selected = productListLayout === value;

              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`settings-layout-option${selected ? ' selected' : ''}`}
                  onClick={() => setProductListLayout(value)}
                >
                  <span className="settings-option-icon">
                    <Icon size={28} aria-hidden="true" />
                  </span>
                  <span className="settings-option-label">{label}</span>
                  <span className="settings-option-description">{description}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="settings-footer-icon" aria-hidden="true">
          <Settings size={18} />
          <span>Pengaturan tersimpan di perangkat ini</span>
        </div>
      </div>
    </div>
  );
}
