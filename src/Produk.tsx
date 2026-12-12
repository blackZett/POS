import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { fmtRp } from './format';
import { Plus, Edit3 } from 'lucide-react';
import { Product } from './types';
import ProductForm from './ProductForm';
import { useDisplaySettings } from './displaySettings';
import './Produk.css';

export default function Produk() {
  const products = useLiveQuery(() => db.products.toArray(), []);
  const categories = useLiveQuery(() => db.categories.toArray(), []) || [];

  const [formOpen, setFormOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const productListLayout = useDisplaySettings(state => state.productListLayout);

  const handleEdit = (p: Product) => {
    setEditProduct(p);
    setFormOpen(true);
  };

  const handleAdd = () => {
    setEditProduct(null);
    setFormOpen(true);
  };

  return (
    <div className="page-container">
      <header className="header">
        <div>
          <h1 className="header-title">Produk</h1>
          <p className="header-subtitle">{products?.length ?? 0} item</p>
        </div>
      </header>

      <div className="scroll-area products-scroll">
        <div className={`products-list products-list--${productListLayout}`}>
        {products?.map(p => {
          // Ambil harga dari varian terkecil untuk ditampilkan di list
          const lowestVariant = [...p.variants].sort((a, b) => a.ratio - b.ratio)[0];

          return (
            <div key={p.id} className={`list-item product-list-item product-list-item--${productListLayout}`}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p className="font-medium text-sm" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {p.name}
                </p>
                <p className="text-xs text-gray-500 product-list-details">
                  {lowestVariant ? fmtRp(lowestVariant.price) : '-'} · Stok {p.stock} {p.baseUnit}
                </p>
                <p className="text-xs text-gray-500 product-list-variants" style={{ fontSize: '0.65rem', marginTop: '2px' }}>
                  {p.variants.length} Varian
                </p>
              </div>
              <div className="list-item-actions">
                <button className="icon-btn edit" onClick={() => handleEdit(p)}>
                  <Edit3 size={18} />
                </button>
              </div>
            </div>
          );
        })}
        </div>
      </div>

      <button className="fab" onClick={handleAdd}>
        <Plus size={24} />
      </button>

      <ProductForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editProduct={editProduct}
        categories={categories}
      />
    </div>
  );
}