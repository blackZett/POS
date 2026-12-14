
import { useState, useEffect } from 'react';
import { db } from './db';
import { useCart } from './cart';
import { fmtRp } from './format';
import { X, CheckCircle2 } from 'lucide-react';
import { Transaction, TransactionItem } from './types';
import { PaymentMethod, useAppSettings } from './appSettings';
import NumpadInput from './NumpadInput';
import './Modal.css';
import './PaymentModal.css';

type Method = PaymentMethod;

const paymentOptions: { value: Method; label: string }[] = [
  { value: 'cash', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer' },
];

interface SuccessState {
  change: number;
  total: number;
  invoiceNo: string;
  method: Method;
}

export default function PaymentModal({
  open, onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  const cart = useCart();
  const enabledPaymentMethods = useAppSettings(state => state.enabledPaymentMethods);
  const confirmBeforeSale = useAppSettings(state => state.confirmBeforeSale);
  const total = cart.total();

  const [method, setMethod] = useState<Method>('cash');
  const [paidStr, setPaidStr] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SuccessState | null>(null);

  useEffect(() => {
    if (open) {
      setMethod(enabledPaymentMethods[0] || 'cash');
      setPaidStr('');
      setSuccess(null);
      setError('');
      setBusy(false);
    }
  }, [open, enabledPaymentMethods]);

  if (!open) return null;

  const paid = Number(paidStr || 0);
  const change = paid - total;

  const quick = Array.from(
    new Set([total, 5000, 10000, 20000, 50000, 100000])
  )
    .filter(v => v >= total)
    .sort((a, b) => a - b)
    .slice(0, 6);

  const canPay =
    cart.items.length > 0 &&
    total > 0 &&
    (method !== 'cash' || paid >= total) &&
    !busy;

  const handlePay = async () => {
    if (!canPay) return;
    if (
      confirmBeforeSale &&
      !window.confirm(`Selesaikan transaksi sebesar ${fmtRp(total)}?`)
    ) return;

    setBusy(true);
    setError('');

    const invoiceNo = `INV-${Date.now()}`;

    const items: TransactionItem[] = cart.items.map(i => ({
      productId: i.productId,
      variantId: i.variantId,
      name: i.name,
      price: i.price,
      qty: i.qty,
      baseQty: i.baseQty,
      unit: i.unit,
    }));

    const paidAmount = method === 'cash' ? paid : total;

    const trx: Transaction = {
      id: crypto.randomUUID(),
      invoiceNo,
      items,
      subtotal: total,
      discount: 0,
      total,
      paymentMethod: method,
      paidAmount,
      change: method === 'cash' ? paid - total : 0,
      cashierId: 'default',
      createdAt: Date.now(),
      synced: 0,
    };

    try {
      await db.transaction(
        'rw',
        db.transactions,
        db.products,
        async () => {
          const required = new Map<string, number>();

          for (const item of items) {
            if (
              !Number.isFinite(item.qty) ||
              item.qty <= 0 ||
              !Number.isFinite(item.baseQty) ||
              item.baseQty <= 0
            ) {
              throw new Error(
                'Jumlah atau rasio barang di keranjang tidak valid.'
              );
            }

            required.set(
              item.productId,
              (required.get(item.productId) || 0) +
                item.qty * item.baseQty
            );
          }

          for (const [productId, qtyNeeded] of required) {
            const product = await db.products.get(productId);

            if (!product) {
              throw new Error(
                'Produk tidak ditemukan. Silakan periksa keranjang.'
              );
            }

            if (
              Number.isFinite(product.costPerBaseUnit) &&
              product.costPerBaseUnit >= 0
            ) {
              for (const item of items) {
                if (item.productId === productId) {
                  item.costPerBaseUnitAtSale = product.costPerBaseUnit;
                }
              }
            }

            if (product.stock < qtyNeeded) {
              throw new Error(
                `Stok ${product.name} tidak cukup. ` +
                `Tersedia ${product.stock} ${product.baseUnit}, ` +
                `dibutuhkan ${qtyNeeded} ${product.baseUnit}.`
              );
            }

            await db.products.update(productId, {
              stock: product.stock - qtyNeeded,
              updatedAt: Date.now(),
              synced: 0,
            });
          }

          await db.transactions.add(trx);
        }
      );

      setSuccess({
        change: trx.change,
        total,
        invoiceNo,
        method
      });

      cart.clear();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Pembayaran gagal disimpan. Coba lagi.'
      );
    } finally {
      setBusy(false);
    }
  };

  const closeAll = () => {
    if (busy) return;

    setSuccess(null);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={closeAll}>
      <div
        className="modal-content"
        style={{ maxHeight: '92vh' }}
        onClick={e => e.stopPropagation()}
      >
        {success ? (
          <div className="success-state">
            <CheckCircle2
              size={60}
              className="text-green-600"
              style={{ margin: '0 auto' }}
            />

            <h2
              className="font-bold text-lg"
              style={{ marginTop: '0.75rem' }}
            >
              Transaksi Berhasil
            </h2>

            <p
              className="text-xs text-gray-500"
              style={{ marginTop: '0.25rem' }}
            >
              {success.invoiceNo}
            </p>

            <div
              className="change-box"
              style={{
                flexDirection: 'column',
                gap: '0.25rem',
                marginTop: '1rem',
                textAlign: 'left'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span className="text-gray-600">Total</span>
                <span className="font-semibold">
                  {fmtRp(success.total)}
                </span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span className="text-gray-600">Metode</span>
                <span className="font-semibold text-green-700">
                  {success.method.toUpperCase()}
                </span>
              </div>

              {success.change > 0 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #e5e7eb',
                  paddingTop: '0.25rem',
                  marginTop: '0.25rem',
                  color: '#15803d'
                }}>
                  <span>Kembalian</span>
                  <span className="font-bold">
                    {fmtRp(success.change)}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={closeAll}
              className="btn-primary"
              style={{ marginTop: '1.25rem' }}
            >
              Transaksi Baru
            </button>
          </div>
        ) : (
          <>
            <div className="modal-header">
              <h2 className="font-bold">Pembayaran</h2>

              <button
                onClick={closeAll}
                className="qty-btn"
                disabled={busy}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="payment-total-box">
                <p className="text-xs text-gray-600">
                  Total Tagihan
                </p>

                <p
                  className="text-3xl font-bold text-green-700"
                  style={{ marginTop: '0.25rem' }}
                >
                  {fmtRp(total)}
                </p>
              </div>

              <div className="payment-methods">
                {paymentOptions.filter(option => enabledPaymentMethods.includes(option.value)).map(({ value: m, label }) => (
                  <button
                    key={m}
                    onClick={() => setMethod(m)}
                    className={`method-btn ${
                      method === m ? 'active' : ''
                    }`}
                    disabled={busy}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {method === 'cash' ? (
                <>
                  <div className="paid-input-wrapper">
                    <label className="text-xs text-gray-600">
                      Uang Diterima
                    </label>

                    <NumpadInput
                      value={paidStr}
                      onChange={setPaidStr}
                      placeholder="0"
                      className="paid-input"
                      disabled={busy}
                    />
                  </div>

                  <div className="quick-amounts">
                    {quick.map(v => (
                      <button
                        key={v}
                        onClick={() => setPaidStr(String(v))}
                        className="quick-btn"
                        disabled={busy}
                      >
                        {v === total ? 'Uang Pas' : fmtRp(v)}
                      </button>
                    ))}
                  </div>

                  {paid >= total && (
                    <div className="change-box">
                      <span className="text-gray-600">
                        Kembalian
                      </span>

                      <span className="font-bold text-green-700">
                        {fmtRp(change)}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div
                  className="change-box"
                  style={{
                    justifyContent: 'center',
                    textAlign: 'center'
                  }}
                >
                  Konfirmasi pembayaran{' '}
                  <b>{method.toUpperCase()}</b>{' '}
                  sebesar {fmtRp(total)}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-sm"
                  style={{
                    color: '#dc2626',
                    marginTop: '0.75rem'
                  }}
                >
                  {error}
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button
                disabled={!canPay}
                onClick={handlePay}
                className="btn-primary"
              >
                {busy
                  ? 'Memproses...'
                  : 'Konfirmasi Pembayaran'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
