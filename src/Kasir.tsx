
import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { Product, ProductVariant } from './types';
import { useCart } from './cart';
import { fmtRp } from './format';
import { Search, ShoppingCart } from 'lucide-react';
import ProductCard from './ProductCard';
import CartSheet from './CartSheet';
import PaymentModal from './PaymentModal';
import QuickAddModal from './QuickAddModal';
import './Kasir.css';

export default function Kasir() {
  const products = useLiveQuery(
    () => db.products.toArray(),
    []
  );

  const categories = useLiveQuery(
    () => db.categories.toArray(),
    []
  );

  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const cart = useCart();

  const filtered = useMemo(() => {
    if (!products) return [];

    return products
      .filter(p => !activeCat || p.categoryId === activeCat)
      .filter(p => {
        const q = search.trim().toLowerCase();

        if (!q) return true;

        return p.name.toLowerCase().includes(q);
      });
  }, [products, activeCat, search]);

  const handleProductClick = (p: Product) => {
    const hasSellableVariant = p.variants.some(v =>
      Number.isFinite(v.ratio) &&
      v.ratio > 0 &&
      v.ratio <= p.stock
    );

    if (p.stock <= 0 || !hasSellableVariant) return;

    setSelectedProduct(p);
  };

  const handleConfirmAdd = (
    p: Product,
    variant: ProductVariant,
    qty: number
  ) => {
    if (
      !Number.isFinite(qty) ||
      qty < 1 ||
      !Number.isFinite(variant.ratio) ||
      variant.ratio <= 0
    ) {
      alert('Jumlah atau varian tidak valid.');
      return;
    }

    // Hitung stok produk yang sudah dipesan di keranjang.
    const alreadyInCart = cart.items
      .filter(item => item.productId === p.id)
      .reduce(
        (sum, item) =>
          sum + item.qty * item.baseQty,
        0
      );

    const baseQtyNeeded = qty * variant.ratio;

    // Pastikan stok mencukupi setelah memperhitungkan keranjang.
    if (alreadyInCart + baseQtyNeeded > p.stock) {
      alert(
        `Stok tidak cukup! Sisa stok setelah keranjang: ${
          Math.max(0, p.stock - alreadyInCart)
        } ${p.baseUnit}`
      );
      return;
    }

    cart.add(
      {
        productId: p.id,
        variantId: variant.id,
        name: `${p.name} ${variant.name}`,
        price: variant.price,
        baseQty: variant.ratio,
        unit: variant.name
      },
      qty
    );

    setSelectedProduct(null);
    setSearch('');
  };

  return (
    <div className="page-container">
      <header className="header">
        <div>
          <h1 className="header-title">
            Toko Sembako
          </h1>

          <p className="header-subtitle">
            Kasir
          </p>
        </div>

        <button
          onClick={() => setCartOpen(true)}
          className="cart-icon-wrapper"
        >
          <ShoppingCart size={22} />

          {cart.count() > 0 && (
            <span className="cart-badge">
              {cart.count()}
            </span>
          )}
        </button>
      </header>

      <div className="search-container">
        <Search size={18} className="search-icon" />

        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Cari produk..."
          className="search-input"
        />
      </div>

      <div className="category-list">
        <button
          onClick={() => setActiveCat(null)}
          className={`category-chip ${
            !activeCat ? 'active' : ''
          }`}
        >
          Semua
        </button>

        {categories?.map(c => (
          <button
            key={c.id}
            onClick={() => setActiveCat(c.id)}
            className={`category-chip ${
              activeCat === c.id ? 'active' : ''
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="scroll-area">
        {filtered.length === 0 ? (
          <div className="empty-state">
            Tidak ada produk
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map(p => (
              <ProductCard
                key={p.id}
                product={p}
                onClick={() => handleProductClick(p)}
              />
            ))}
          </div>
        )}
      </div>

      {cart.count() > 0 && (
        <div className="floating-bar">
          <button
            onClick={() => setCartOpen(true)}
            className="floating-btn"
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.875rem'
              }}
            >
              <ShoppingCart size={18} />
              {cart.count()} item
            </span>

            <span className="font-bold">
              {fmtRp(cart.total())}
            </span>
          </button>
        </div>
      )}

      <QuickAddModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={handleConfirmAdd}
      />

      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false);
          setPayOpen(true);
        }}
      />

      <PaymentModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
      />
    </div>
  );
}
