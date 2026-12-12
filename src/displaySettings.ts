import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ProductListLayout = 'name' | 2 | 4 | 10;

interface DisplaySettingsState {
  productListLayout: ProductListLayout;
  setProductListLayout: (layout: ProductListLayout) => void;
}

export const useDisplaySettings = create<DisplaySettingsState>()(
  persist(
    set => ({
      productListLayout: 2,
      setProductListLayout: productListLayout => set({ productListLayout }),
    }),
    { name: 'pos_display_settings' }
  )
);
