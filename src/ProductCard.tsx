import { Product } from './types';
import { fmtRp } from './format';
import './ProductCard.css';

export default function ProductCard({
  product, onClick,
}: { product: Product; onClick: () => void }) {
  const out = product.stock <= 0;
  const low = product.stock <= product.lowStockThreshold;

  // Ambil harga dari varian dengan rasio terkecil (harga termurah)
  const lowestVariant = [...product.variants].sort((a, b) => a.ratio - b.ratio)[0];

  return (
    <button onClick={onClick} disabled={out} className="product-card">
      <p className="product-name">{product.name}</p>
      <p className="product-price">{lowestVariant ? fmtRp(lowestVariant.price) : '-'}</p>
      <p className={`product-stock ${low ? 'low' : ''}`}>
        Stok: {product.stock} {product.baseUnit}
      </p>
    </button>
  );
}