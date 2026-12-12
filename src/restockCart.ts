import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product, ProductVariant } from './types';

export interface RestockItem {
  isNewProduct: boolean;
  productId?: string; // Kosong jika barang baru
  name: string;
  baseUnit: string;
  categoryId: string;
  variants: ProductVariant[];
  costPerBaseUnit: number;

  // Info Belanja
  beliVariantName: string;
  beliQty: number;
  hppBeliTotal: number;
  qtyMasukBaseUnit: number;
}

interface RestockState {
  items: RestockItem[];
  add: (item: RestockItem) => void;
  remove: (index: number) => void;
  clear: () => void;
  count: () => number;
}

export const useRestockCart = create<RestockState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => set(s => ({ items: [...s.items, item] })),
      remove: (index) => set(s => ({ items: s.items.filter((_, i) => i !== index) })),
      clear: () => set({ items: [] }),
      count: () => get().items.length,
    }),
    { name: 'pos_restock_cart' }
  )
);