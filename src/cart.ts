import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;      // "Tapioka 1 Bal"
  price: number;
  qty: number;       // Jumlah item (misal: 1)
  baseQty: number;   // Pengurangan stok (misal: 25)
  unit: string;      // Satuan varian (misal: "Bal")
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  inc: (variantId: string) => void;
  dec: (variantId: string) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item, qty = 1) => set(s => {
        const found = s.items.find(i => i.variantId === item.variantId);
        if (found) {
          return {
            items: s.items.map(i =>
              i.variantId === item.variantId ? { ...i, qty: i.qty + qty } : i
            ),
          };
        }
        return { items: [...s.items, { ...item, qty }] };
      }),
      inc: id => set(s => ({
        items: s.items.map(i => i.variantId === id ? { ...i, qty: i.qty + 1 } : i),
      })),
      dec: id => set(s => ({
        items: s.items
          .map(i => i.variantId === id ? { ...i, qty: i.qty - 1 } : i)
          .filter(i => i.qty > 0),
      })),
      remove: id => set(s => ({ items: s.items.filter(i => i.variantId !== id) })),
      clear: () => set({ items: [] }),
      total: () => get().items.reduce((sum, i) => sum + i.price * i.qty, 0),
      count: () => get().items.reduce((sum, i) => sum + i.qty, 0),
    }),
    { name: 'pos_cart' }
  )
);