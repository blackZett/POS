
import { useState, useEffect } from 'react';
import { db } from './db';
import { Product, Category, ProductVariant } from './types';
import { X, Plus, Trash2 } from 'lucide-react';
import NumpadInput from './NumpadInput';
import './Modal.css';
import './ProductForm.css';

interface Props {
  open: boolean;
  onClose: () => void;
  editProduct: Product | null;
  categories: Category[];
}

export default function ProductForm({
  open, onClose, editProduct, categories
}: Props) {
  const [name, setName] = useState('');
  const [baseUnit, setBaseUnit] = useState('pcs');
  const [categoryId, setCategoryId] = useState('');
  const [variants, setVariants] = useState<Partial<ProductVariant>[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      if (editProduct) {
        setName(editProduct.name);
        setBaseUnit(editProduct.baseUnit);
        setCategoryId(editProduct.categoryId || '');
        setVariants(editProduct.variants);
      } else {
        setName('');
        setBaseUnit('pcs');
        setCategoryId(categories[0]?.id || '');

        setVariants([{
          name: '1 pcs',
          ratio: 1,
          price: 0
        }]);
      }
    }
  }, [open, editProduct, categories]);

  if (!open) return null;

  const handleSave = async () => {
    if (!name.trim() || !baseUnit.trim()) {
      return alert('Nama dan Base Unit wajib diisi!');
    }

    if (variants.length === 0) {
      return alert('Minimal harus ada 1 varian harga!');
    }

    for (const v of variants) {
      if (
        !v.name?.trim() ||
        !Number.isFinite(Number(v.ratio)) ||
        Number(v.ratio) <= 0 ||
        !Number.isFinite(Number(v.price)) ||
        Number(v.price) <= 0
      ) {
        return alert(
          'Setiap varian wajib memiliki nama, rasio lebih dari 0, dan harga jual lebih dari 0.'
        );
      }
    }

    setBusy(true);

    try {
      const finalVariants: ProductVariant[] = variants.map(v => ({
        id: v.id || crypto.randomUUID(),
        name: v.name!.trim(),
        ratio: Number(v.ratio),
        price: Number(v.price),
        marginPercent: v.marginPercent || 0
      }));

      const data: Omit<
        Product,
        'id' | 'createdAt' | 'updatedAt'
      > = {
        name: name.trim(),
        baseUnit: baseUnit.trim(),
        categoryId,
        variants: finalVariants,
        stock: editProduct ? editProduct.stock : 0,
        costPerBaseUnit: editProduct
          ? editProduct.costPerBaseUnit
          : 0,
        lowStockThreshold: 5,
        synced: 0,
      };

      if (editProduct) {
        await db.products.update(editProduct.id, {
          ...data,
          updatedAt: Date.now()
        });
      } else {
        await db.products.add({
          ...data,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      }

      onClose();

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan produk.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editProduct) return;

    if (confirm(
      `Yakin mau hapus ${editProduct.name}? Semua data stok dan variannya akan hilang.`
    )) {
      try {
        await db.products.delete(editProduct.id);
        onClose();
      } catch (error) {
        alert(
          error instanceof Error
            ? error.message
            : 'Gagal menghapus produk.'
        );
      }
    }
  };

  const updateVariant = (
    index: number,
    field: string,
    value: string | number
  ) => {
    const newVariants = [...variants];

    newVariants[index] = {
      ...newVariants[index],
      [field]: value
    };

    setVariants(newVariants);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxHeight: '90vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="font-bold">
            {editProduct ? 'Edit Produk' : 'Tambah Produk'}
          </h2>

          <button onClick={onClose} className="qty-btn">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Nama Produk</label>

            <input
              type="text"
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Misal: Tapioka / Kapal Api"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                Satuan Terkecil (Base Unit)
              </label>

              <input
                type="text"
                className="form-input"
                value={baseUnit}
                onChange={e => setBaseUnit(e.target.value)}
                placeholder="kg / pcs / saset"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Kategori</label>

              <select
                className="form-select"
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{
            borderTop: '1px dashed #e5e7eb',
            margin: '1rem 0'
          }} />

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.5rem'
          }}>
            <label className="form-label" style={{ margin: 0 }}>
              Varian & Harga Jual
            </label>

            <span className="text-xs text-gray-500">
              Rasio = jumlah {baseUnit} per varian
            </span>
          </div>

          {variants.map((v, i) => (
            <div
              key={i}
              className="form-row product-form-variant-row"
              style={{
                marginBottom: '0.5rem',
                alignItems: 'center'
              }}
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
                  className="form-input"
                  placeholder="Rasio (25)"
                  value={v.ratio ?? ''}
                  allowDecimal
                  onChange={value =>
                    updateVariant(
                      i,
                      'ratio',
                      value === '' ? 0 : Number(value)
                    )
                  }
                />
              </div>

              <div
                className="form-group"
                style={{ margin: 0, flex: 2 }}
              >
                <NumpadInput
                  className="form-input"
                  placeholder="Harga (Rp)"
                  value={v.price ?? ''}
                  onChange={value =>
                    updateVariant(
                      i,
                      'price',
                      value === '' ? 0 : Number(value)
                    )
                  }
                />
              </div>

              <button
                onClick={() => removeVariant(i)}
                className="btn-delete"
                disabled={variants.length === 1}
                style={{
                  opacity: variants.length === 1 ? 0.3 : 1
                }}
              >
                <Trash2 size={18} />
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
              display: 'flex',
              justifyContent: 'center',
              gap: '0.5rem',
              alignItems: 'center'
            }}
            onClick={() =>
              setVariants([
                ...variants,
                { name: '', ratio: 1, price: 0 }
              ])
            }
          >
            <Plus size={16} />
            Tambah Baris Varian
          </button>

          {editProduct && (
            <button
              className="btn-danger"
              onClick={handleDelete}
              style={{ marginTop: '1.5rem' }}
            >
              Hapus Produk
            </button>
          )}
        </div>

        <div className="modal-footer">
          <button
            disabled={busy}
            onClick={handleSave}
            className="btn-primary"
          >
            {busy ? 'Menyimpan...' : 'Simpan Produk'}
          </button>
        </div>
      </div>
    </div>
  );
}
