
import { useState, useEffect } from 'react';
import { Product, ProductVariant } from './types';
import { fmtRp } from './format';
import { X, Minus, Plus } from 'lucide-react';
import NumpadInput from './NumpadInput';

interface Props {
  product: Product | null;
  onClose: () => void;
  onConfirm: (
    product: Product,
    variant: ProductVariant,
    qty: number
  ) => void;
}

export default function QuickAddModal({
  product, onClose, onConfirm
}: Props) {
  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariant | null>(null);

  const [qty, setQty] = useState(1);
  const [inputVal, setInputVal] = useState('1');

  useEffect(() => {
    if (product) {
      setSelectedVariant(
        product.variants.find(v =>
          Number.isFinite(v.ratio) &&
          v.ratio > 0 &&
          v.ratio <= product.stock
        ) || null
      );

      setQty(1);
      setInputVal('1');
    }
  }, [product]);

  if (!product || !selectedVariant) return null;

  const maxQtyAvailable = Math.floor(
    product.stock / selectedVariant.ratio
  );

  const handleQtyChange = (val: number) => {
    let newQty = Number.isFinite(val)
      ? Math.floor(val)
      : 1;

    if (maxQtyAvailable < 1) return;

    if (newQty < 1) newQty = 1;
    if (newQty > maxQtyAvailable) {
      newQty = maxQtyAvailable;
    }

    setQty(newQty);
    setInputVal(String(newQty));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxHeight: '80vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="font-bold text-sm">
            Pilih Varian & Jumlah
          </h2>

          <button
            onClick={onClose}
            className="qty-btn"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="font-semibold text-lg text-center">
            {product.name}
          </p>

          <p className="text-xs text-gray-500 text-center mt-1">
            Maksimal: {maxQtyAvailable} {selectedVariant.name}
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.5rem',
            marginTop: '1rem'
          }}>
            {product.variants.map(v => {
              const canSell =
                Number.isFinite(v.ratio) &&
                v.ratio > 0 &&
                product.stock >= v.ratio;

              return (
                <button
                  key={v.id}
                  disabled={!canSell}
                  onClick={() => {
                    setSelectedVariant(v);
                    setQty(1);
                    setInputVal('1');
                  }}
                  className={`method-btn ${
                    selectedVariant.id === v.id ? 'active' : ''
                  }`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '0.75rem',
                    opacity: canSell ? 1 : 0.4
                  }}
                >
                  <span className="font-bold">
                    {v.name}
                  </span>

                  <span className="text-sm">
                    {fmtRp(v.price)}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            marginTop: '1.5rem'
          }}>
            <button
              onClick={() => handleQtyChange(qty - 1)}
              className="qty-btn"
              style={{
                padding: '0.75rem',
                borderRadius: '50%'
              }}
              disabled={qty <= 1}
            >
              <Minus size={20} />
            </button>

            <NumpadInput
              value={inputVal}
              onChange={value => {
                const parsed = parseInt(value, 10);

                if (value === '') {
                  setInputVal('');
                  setQty(0);
                } else if (
                  Number.isFinite(parsed) &&
                  parsed > 0
                ) {
                  const safeQty = Math.min(
                    parsed,
                    maxQtyAvailable
                  );

                  setInputVal(String(safeQty));
                  setQty(safeQty);
                }
              }}
              className="form-input"
              style={{
                width: '5rem',
                textAlign: 'center',
                fontSize: '1.5rem',
                fontWeight: 'bold',
                padding: '0.25rem'
              }}
              maxLength={6}
            />

            <button
              onClick={() => handleQtyChange(qty + 1)}
              className="qty-btn"
              style={{
                padding: '0.75rem',
                borderRadius: '50%'
              }}
              disabled={qty >= maxQtyAvailable}
            >
              <Plus size={20} />
            </button>
          </div>

          <div style={{
            marginTop: '1.5rem',
            borderTop: '1px dashed #e5e7eb',
            paddingTop: '1rem'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 'bold'
            }}>
              <span>Subtotal</span>

              <span className="text-green-700">
                {fmtRp(selectedVariant.price * qty)}
              </span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            disabled={qty < 1 || qty > maxQtyAvailable}
            onClick={() =>
              onConfirm(product, selectedVariant, qty)
            }
            className="btn-primary"
          >
            Tambahkan ke Keranjang
          </button>
        </div>
      </div>
    </div>
  );
}
