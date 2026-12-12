
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { useCart } from './cart';
import { fmtRp } from './format';
import {
  X,
  Minus,
  Plus,
  Trash2
} from 'lucide-react';
import './Modal.css';
import './CartSheet.css';

export default function CartSheet({
  open,
  onClose,
  onCheckout
}: {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}) {
  const cart = useCart();

  const products = useLiveQuery(
    () => db.products.toArray(),
    []
  );

  if (!open) return null;

  const increase = (variantId: string) => {
    const item = cart.items.find(
      i => i.variantId === variantId
    );

    if (!item) return;

    const product = products?.find(
      p => p.id === item.productId
    );

    if (!product) {
      alert('Data produk belum tersedia. Coba lagi sebentar.');
      return;
    }

    const alreadyInCart = cart.items
      .filter(i => i.productId === item.productId)
      .reduce(
        (sum, i) => sum + i.qty * i.baseQty,
        0
      );

    if (alreadyInCart + item.baseQty > product.stock) {
      alert(
        `Stok ${product.name} tidak cukup. ` +
        `Stok tersedia: ${product.stock} ${product.baseUnit}.`
      );
      return;
    }

    cart.inc(variantId);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="font-bold">
            Keranjang ({cart.count()})
          </h2>

          <button
            onClick={onClose}
            className="qty-btn"
            aria-label="Tutup"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {cart.items.length === 0 && (
            <p className="empty-state">
              Keranjang kosong
            </p>
          )}

          {cart.items.map(it => (
            <div
              key={it.variantId}
              className="cart-item"
            >
              <div className="cart-item-info">
                <p className="cart-item-name">
                  {it.name}
                </p>

                <p className="cart-item-price">
                  {fmtRp(it.price)}
                </p>
              </div>

              <button
                onClick={() => cart.dec(it.variantId)}
                className="qty-btn"
                aria-label="Kurangi jumlah"
              >
                <Minus size={14} />
              </button>

              <span className="qty-val">
                {it.qty}
              </span>

              <button
                onClick={() => increase(it.variantId)}
                className="qty-btn"
                aria-label="Tambah jumlah"
              >
                <Plus size={14} />
              </button>

              <button
                onClick={() => cart.remove(it.variantId)}
                className="btn-delete"
                aria-label="Hapus item"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '0.5rem',
              fontSize: '0.875rem'
            }}
          >
            <span className="text-gray-600">
              Total
            </span>

            <span className="font-bold text-lg">
              {fmtRp(cart.total())}
            </span>
          </div>

          <button
            disabled={cart.items.length === 0}
            onClick={onCheckout}
            className="btn-primary"
          >
            Bayar
          </button>
        </div>
      </div>
    </div>
  );
}
