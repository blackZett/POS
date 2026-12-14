export interface ProductVariant {
  id: string;
  name: string;      // "1 Bal", "1 kg", "1/4 kg"
  ratio: number;     // 25, 1, 0.25 (kelipatan baseUnit)
  price: number;     // Harga jual varian ini
  marginPercent: number; // Persentase untung saat ini (disimpan untuk acuan restock)
}

export interface Product {
  id: string;
  name: string;
  baseUnit: string;  // "kg", "saset", "pcs"
  stock: number;     // Disimpan dalam baseUnit
  costPerBaseUnit: number; // HPP per kg / per saset
  variants: ProductVariant[];
  categoryId?: string;
  lowStockThreshold: number;
  createdAt: number;
  updatedAt: number;
  synced: 0 | 1;
}

export interface TransactionItem {
  productId: string;
  variantId: string;
  name: string;      // "Tapioka 1 Bal"
  price: number;     // Harga jual varian
  qty: number;       // Jumlah yang dibeli user (misal: 1)
  baseQty: number;   // Pengurangan stok dalam baseUnit (misal: 25 kg)
  unit: string;      // "Bal"
  costPerBaseUnitAtSale?: number;
}

export interface Transaction {
  id: string;
  invoiceNo: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'qris' | 'transfer';
  paidAmount: number;
  change: number;
  cashierId: string;
  createdAt: number;
  synced: 0 | 1;
}

export interface Category { id: string; name: string; }
export interface User { id: string; name: string; role: 'owner' | 'cashier'; }
export interface AppMeta { key: string; value: unknown; }