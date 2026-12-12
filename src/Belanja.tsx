
import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { Product } from './types';
import { fmtRp } from './format';
import {
  ShoppingBasket,
  Trash2,
  PlusCircle
} from 'lucide-react';
import { useRestockCart } from './restockCart';
import BelanjaModal from './BelanjaModal';
import './Belanja.css';

export default function Belanja() {
  const products = useLiveQuery(
    () => db.products.toArray(),
    []
  );

  const categories = useLiveQuery(
    () => db.categories.toArray(),
    []
  ) || [];

  const restockCart = useRestockCart();

  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [newProductName, setNewProductName] = useState('');
  const [busy, setBusy] = useState(false);

  const suggestions = useMemo(() => {
    if (!products || !search.trim()) return [];

    const q = search.toLowerCase().trim();

    return products
      .filter(p => p.name.toLowerCase().includes(q))
      .slice(0, 3);
  }, [products, search]);

  const openRestock = (p: Product) => {
    setSelectedProduct(p);
    setNewProductName('');
    setShowSuggestions(false);
    setModalOpen(true);
  };

  const openNew = () => {
    setSelectedProduct(null);
    setNewProductName(search.trim());
    setShowSuggestions(false);
    setModalOpen(true);
  };

  const handleProcessAll = async () => {
    if (busy || restockCart.items.length === 0) return;

    if (!confirm(
      'Simpan semua daftar belanja ini ke database?'
    )) return;

    setBusy(true);

    const now = Date.now();

    try {
      await db.transaction(
        'rw',
        db.products,
        async () => {
          for (const item of restockCart.items) {
            if (
              !Number.isFinite(item.qtyMasukBaseUnit) ||
              item.qtyMasukBaseUnit <= 0 ||
              !Number.isFinite(item.costPerBaseUnit) ||
              item.costPerBaseUnit <= 0
            ) {
              throw new Error(
                `Data restock ${item.name} tidak valid.`
              );
            }

            if (item.isNewProduct) {
              await db.products.add({
                id: crypto.randomUUID(),
                name: item.name,
                baseUnit: item.baseUnit,
                stock: item.qtyMasukBaseUnit,
                costPerBaseUnit: item.costPerBaseUnit,
                variants: item.variants,
                categoryId: item.categoryId || undefined,
                lowStockThreshold: 5,
                createdAt: now,
                updatedAt: now,
                synced: 0
              });
            } else if (item.productId) {
              const existing = await db.products.get(
                item.productId
              );

              if (!existing) {
                throw new Error(
                  `Produk ${item.name} sudah tidak ditemukan.`
                );
              }

              await db.products.update(item.productId, {
                name: item.name.trim(),
                stock:
                  existing.stock + item.qtyMasukBaseUnit,
                costPerBaseUnit: item.costPerBaseUnit,
                variants: item.variants,
                updatedAt: now,
                synced: 0
              });
            } else {
              throw new Error(
                `Referensi produk ${item.name} tidak valid.`
              );
            }
          }
        }
      );

      alert('Semua belanjaan berhasil diproses!');

      restockCart.clear();
      setSearch('');

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Gagal memproses belanjaan. Silakan coba lagi.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-container">
      <header className="header">
        <div>
          <h1 className="header-title">
            Belanja / Restock
          </h1>
          <p className="header-subtitle">
            Masukkan kulakan ke daftar
          </p>
        </div>
      </header>

      <div className="scroll-area">
        <div className="belanja-container">

          <div
            className="belanja-card"
            style={{ zIndex: 10 }}
          >
            <div
              className="form-group"
              style={{
                position: 'relative',
                marginBottom: 0
              }}
            >
              <label className="form-label">
                Cari Barang Belanjaan
              </label>

              <input
                type="text"
                className="form-input"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Ketik nama barang lama / baru..."
                autoComplete="off"
              />

              {showSuggestions && search.trim().length > 0 && (
                <div className="suggestion-box">
                  {suggestions.map(p => (
                    <div
                      key={p.id}
                      className="suggestion-item"
                      onClick={() => openRestock(p)}
                    >
                      <div>
                        <div className="suggestion-name">
                          {p.name}
                        </div>

                        <div className="suggestion-price">
                          Stok: {p.stock} {p.baseUnit}
                        </div>
                      </div>

                      <span className="text-xs text-green-700 font-bold">
                        Pilih
                      </span>
                    </div>
                  ))}

                  <div
                    className="suggestion-item"
                    style={{ background: '#f0fdf4' }}
                    onClick={openNew}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: '#16a34a',
                        fontWeight: 'bold'
                      }}
                    >
                      <PlusCircle size={18} />
                      Buat Produk Baru "{search}"
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="belanja-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.5rem'
              }}
            >
              <h2 className="font-bold text-sm">
                Daftar Belanja ({restockCart.count()})
              </h2>

              {restockCart.count() > 0 && (
                <button
                  onClick={restockCart.clear}
                  className="text-xs text-red-500 font-medium"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {restockCart.items.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-6">
                Belum ada barang belanjaan.
              </p>
            ) : (
              <div className="restock-cart-list">
                {restockCart.items.map((it, idx) => (
                  <div key={idx} className="restock-item">
                    <div>
                      <p className="restock-item-title">
                        {it.name}
                      </p>

                      <p className="restock-item-desc">
                        Beli: {it.beliQty} {it.beliVariantName}
                        {' | '}
                        Masuk: {it.qtyMasukBaseUnit} {it.baseUnit}
                      </p>

                      <p className="restock-item-desc text-green-700 font-bold">
                        HPP: {fmtRp(it.hppBeliTotal)}
                      </p>
                    </div>

                    <button
                      onClick={() => restockCart.remove(idx)}
                      className="btn-delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {restockCart.count() > 0 && (
        <div className="restock-total-bar">
          <button
            onClick={handleProcessAll}
            disabled={busy}
            className="btn-primary"
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '0.5rem',
              alignItems: 'center'
            }}
          >
            <ShoppingBasket size={18} />
            {busy
              ? 'Memproses...'
              : `Proses Semua Belanjaan (${restockCart.count()})`}
          </button>
        </div>
      )}

      <BelanjaModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editProduct={selectedProduct}
        initialName={newProductName}
        categories={categories}
        onAdd={item => restockCart.add(item)}
      />
    </div>
  );
}
