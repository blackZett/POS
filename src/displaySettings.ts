import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CashierGridColumns = 1 | 2 | 3 | 4;

interface DisplaySettingsState {
  cashierGridColumns: CashierGridColumns;
  setCashierGridColumns: (columns: CashierGridColumns) => void;
}

export const useDisplaySettings = create<DisplaySettingsState>()(
  persist(
    set => ({
      cashierGridColumns: 4,
      setCashierGridColumns: cashierGridColumns => set({ cashierGridColumns }),
    }),
    { name: 'pos_cashier_grid_settings' }
  )
);
