
import { useState, useEffect, useMemo } from 'react';
import { Product, ProductVariant, Category } from './types';
import { fmtRp, roundUp500, hitungPersen } from './format';
import { X } from 'lucide-react';
import NumpadInput from './NumpadInput';
import { RestockItem } from './restockCart';
import './Modal.css';
import './BelanjaModal.css';

interface Props {
  open: boolean;
  onClose: () => void;
  editProduct: Product | null;
  initialName: string;
  categories: Category[];
  onAdd: (item: RestockItem) => void;
}

export default function BelanjaModal({
  open, onClose, editProduct, initialName, categories, onAdd
}: Props) {
  const isNew = !editProduct;

  const [name, setName] = useState('');
  const [baseUnit, setBaseUnit] = useState('pcs');
  const [categoryId, setCategoryId] = useState('');
  const [targetMargin, setTargetMargin] = useState('10');
  const [variants, setVariants] = useState<Partial<ProductVariant>[]>([]);
  const [beliVariantId, setBeliVariantId] = useState('');
  const [beliQty, setBeliQty] = useState('');
  const [hppBeli, setHppBeli] = useState('');
  const [editVariants, setEditVariants] = useState<
    { id: string; price: number }[]
  >([]);

  useEffect(() => {
    if (!open) return;

    if (editProduct) {
      setName(editProduct.name);
      setBaseUnit(editProduct.baseUnit);
      setCategoryId(editProduct.categoryId || '');
      setVariants(editProduct.variants.map(v => ({ ...v })));

      const largest = [...editProduct.variants]
        .sort((a, b) => b.ratio - a.ratio)[0];

      setBeliVariantId(largest?.id || '');

      setEditVariants(
        editProduct.variants.map(v => ({
          id: v.id,
          price: v.price
        }))
      );
    } else {
      const firstVariantId = crypto.randomUUID();

      setName(initialName);
      setBaseUnit('pcs');
      setCategoryId(categories[0]?.id || '');
      setTargetMargin('10');

      setVariants([{
        id: firstVariantId,
        name: '1 pcs',
        ratio: 1,
        price: 0,
        marginPercent: 0
      }]);

      setBeliVariantId(firstVariantId);

      setEditVariants([{
        id: firstVariantId,
        price: 0
      }]);
    }

    setBeliQty('');
    setHppBeli('');
  }, [open, editProduct, initialName, categories]);

  const selectedVariantInfo = useMemo(
    () => variants.find(v => v.id === beliVariantId),
    [variants, beliVariantId]
  );

  const qtyNumber = Number(beliQty);
  const totalCost = Number(hppBeli);

  const totalBaseQty =
    qtyNumber * Number(selectedVariantInfo?.ratio || 0);

  const hppPerBaseUnitBaru =
    totalBaseQty > 0 && totalCost > 0
      ? totalCost / totalBaseQty
      : 0;

  useEffect(() => {
    if (hppPerBaseUnitBaru <= 0) return;

    setEditVariants(variants.map(v => {
      const id = v.id || '';

      const margin = !isNew && editProduct
        ? Number(v.marginPercent || 0) / 100
        : Number(targetMargin) / 100;

      const cost =
        hppPerBaseUnitBaru * Number(v.ratio || 0);

      const suggested = cost * (1 + margin);

      const rounded = suggested < 10000
        ? Math.ceil(suggested / 100) * 100
        : roundUp500(suggested);

      return { id, price: rounded };
    }));
  }, [
    hppPerBaseUnitBaru,
    variants,
    targetMargin,
    isNew,
    editProduct
  ]);

  if (!open) return null;

  const handleAdd = () => {
    if (!name.trim() || !baseUnit.trim()) {
      return alert('Nama produk dan base unit wajib diisi.');
    }

    if (variants.length === 0) {
      return alert('Minimal harus ada satu varian.');
    }

    if (variants.some(v =>
      !v.id ||
      !v.name?.trim() ||
      !Number.isFinite(Number(v.ratio)) ||
      Number(v.ratio) <= 0
    )) {
      return alert(
        'Pastikan setiap varian memiliki ID, nama, dan rasio lebih dari 0.'
      );
    }

    if (!selectedVariantInfo) {
      return alert('Pilih satuan pembelian terlebih dahulu.');
    }

    if (
      !Number.isFinite(qtyNumber) ||
      qtyNumber <= 0 ||
      !Number.isFinite(totalCost) ||
      totalCost <= 0
    ) {
      return alert('Jumlah beli dan HPP total harus lebih dari 0.');
    }

    if (hppPerBaseUnitBaru <= 0) {
      return alert('Perhitungan HPP tidak valid.');
    }

    if (variants.some(v =>
      Number(
        editVariants.find(ev => ev.id === v.id)?.price ??
        v.price ??
        0
      ) <= 0
    )) {
      return alert('Harga jual setiap varian harus lebih dari 0.');
    }

    const finalVariants: ProductVariant[] = variants.map(v => {
      const id = v.id as string;

      const finalPrice = Number(
        editVariants.find(ev => ev.id === id)?.price ??
        v.price ??
        0
      );

      const ratio = Number(v.ratio);

      return {
        id,
        name: String(v.name).trim(),
        ratio,
        price: finalPrice,
        marginPercent: hitungPersen(
          hppPerBaseUnitBaru * ratio,
          finalPrice
        ),
      };
    });

    const item: RestockItem = {
      isNewProduct: isNew,
      productId: editProduct?.id,
      name: name.trim(),
      baseUnit: baseUnit.trim(),
      categoryId,
      variants: finalVariants,
      costPerBaseUnit: hppPerBaseUnitBaru,
      beliVariantName: selectedVariantInfo.name || '',
      beliQty: qtyNumber,
      hppBeliTotal: totalCost,
      qtyMasukBaseUnit: totalBaseQty,
    };

    onAdd(item);
    onClose();
  };

  const updateVariant = (
    index: number,
    field: 'name' | 'ratio',
    value: string | number
  ) => {
    setVariants(current =>
      current.map((v, i) =>
        i === index ? { ...v, [field]: value } : v
      )
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxHeight: '95vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="font-bold">
            {isNew ? 'Barang Baru' : 'Restock Barang'}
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
          <div className="form-group">
            <label className="form-label">Nama Produk</label>
            <input
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          {isNew && <>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Base Unit</label>
                <input
                  className="form-input"
                  value={baseUnit}
                  onChange={e => setBaseUnit(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select
                  className="form-select"
                  value={categoryId}
                  onChange={e => setCategoryId(e.target.value)}
                >
                  <option value="">Tanpa kategori</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Target Untung (%)
              </label>

              <NumpadInput
                value={targetMargin}
                onChange={setTargetMargin}
                placeholder="10"
              />

              <p className="text-xs text-gray-500">
                Dipakai untuk menghitung saran harga jual.
              </p>
            </div>

            <p className="text-sm font-semibold">
              Daftar Varian
            </p>

            {variants.map((v, i) => (
              <div
                key={v.id}
                className="form-row"
                style={{ margin: '0.5rem 0' }}
              >
                <div
                  className="form-group"
                  style={{ margin: 0, flex: 2 }}
                >
                  <input
                    className="form-input"
                    placeholder="Nama (1 Bal)"
                    value={v.name || ''}
                    onChange={e =>
                      updateVariant(i, 'name', e.target.value)
                    }
                  />
                </div>

                <div
                  className="form-group"
                  style={{ margin: 0, flex: 1 }}
                >
                  <NumpadInput
                    value={v.ratio ?? ''}
                    onChange={value =>
                      updateVariant(
                        i,
                        'ratio',
                        value === '' ? 0 : Number(value)
                      )
                    }
                    allowDecimal
                    placeholder="Rasio"
                  />
                </div>

                <button
                  onClick={() => {
                    setVariants(current =>
                      current.filter((_, idx) => idx !== i)
                    );

                    setEditVariants(current =>
                      current.filter(p => p.id !== v.id)
                    );
                  }}
                  className="btn-delete"
                  disabled={variants.length === 1}
                  aria-label="Hapus varian"
                >
                  <X size={16} />
                </button>
              </div>
            ))}

            <button
              className="btn-primary"
              style={{
                background: '#f3f4f6',
                color: '#374151',
                padding: '0.5rem',
                fontSize: '0.875rem',
                marginBottom: '1rem'
              }}
              onClick={() => {
                const id = crypto.randomUUID();

                setVariants(current => [
                  ...current,
                  {
                    id,
                    name: '',
                    ratio: 1,
                    price: 0,
                    marginPercent: 0
                  }
                ]);

                setEditVariants(current => [
                  ...current,
                  { id, price: 0 }
                ]);
              }}
            >
              + Tambah Varian
            </button>
          </>}

          <div style={{
            borderTop: '1px dashed #e5e7eb',
            margin: '1rem 0'
          }} />

          <p className="text-sm font-semibold mb-2">
            Data Belanja (Kulakan)
          </p>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Beli Satuan</label>

              <select
                className="form-select"
                value={beliVariantId}
                onChange={e => setBeliVariantId(e.target.value)}
              >
                {variants.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name || 'Varian belum diberi nama'}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Jumlah Beli</label>

              <NumpadInput
                value={beliQty}
                onChange={setBeliQty}
                allowDecimal
                placeholder="0"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">HPP Total Beli</label>

            <NumpadInput
              value={hppBeli}
              onChange={setHppBeli}
              placeholder="Misal: 502500"
            />

            {hppPerBaseUnitBaru > 0 && (
              <p className="text-xs text-green-600 mt-1">
                HPP per {baseUnit}: {fmtRp(hppPerBaseUnitBaru)}
              </p>
            )}
          </div>

          {hppPerBaseUnitBaru > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <p className="text-sm font-semibold mb-2">
                Rekomendasi Harga Jual
              </p>

              <table className="variant-table">
                <thead>
                  <tr>
                    <th>Varian</th>
                    <th>HPP Baru</th>
                    <th>Saran Jual</th>
                    <th>%</th>
                  </tr>
                </thead>

                <tbody>
                  {variants.map(v => {
                    const id = v.id || '';

                    const currentPrice =
                      editVariants.find(ev => ev.id === id)?.price ??
                      Number(v.price || 0);

                    const variantCost =
                      hppPerBaseUnitBaru * Number(v.ratio || 0);

                    const margin = hitungPersen(
                      variantCost,
                      currentPrice
                    );

                    return (
                      <tr key={id}>
                        <td>{v.name}</td>
                        <td>{fmtRp(variantCost)}</td>

                        <td>
                          <NumpadInput
                            className="saran-input"
                            value={currentPrice || ''}
                            onChange={value =>
                              setEditVariants(current =>
                                current.map(p =>
                                  p.id === id
                                    ? { ...p, price: Number(value) }
                                    : p
                                )
                              )
                            }
                            placeholder="Harga"
                          />
                        </td>

                        <td className={`badge-persen ${
                          margin > 0 ? 'naik' : 'turun'
                        }`}>
                          {margin.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={handleAdd} className="btn-primary">
            Masukkan ke Daftar Belanja
          </button>
        </div>
      </div>
    </div>
  );
}
