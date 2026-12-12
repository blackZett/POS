import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AppTheme = 'light' | 'dark' | 'system';
export type AppFontSize = 'small' | 'medium' | 'large';
export type PaymentMethod = 'cash' | 'qris' | 'transfer';

interface AppSettingsState {
  theme: AppTheme;
  fontSize: AppFontSize;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeLogo: string;
  enabledPaymentMethods: PaymentMethod[];
  confirmBeforeSale: boolean;
  setTheme: (theme: AppTheme) => void;
  setFontSize: (fontSize: AppFontSize) => void;
  setStoreInfo: (info: Partial<Pick<AppSettingsState, 'storeName' | 'storeAddress' | 'storePhone' | 'storeLogo'>>) => void;
  setEnabledPaymentMethods: (methods: PaymentMethod[]) => void;
  setConfirmBeforeSale: (enabled: boolean) => void;
  reset: () => void;
}

const initialSettings = {
  theme: 'system' as AppTheme,
  fontSize: 'medium' as AppFontSize,
  storeName: 'Toko Sembako',
  storeAddress: '',
  storePhone: '',
  storeLogo: '',
  enabledPaymentMethods: ['cash', 'qris', 'transfer'] as PaymentMethod[],
  confirmBeforeSale: true,
};

export const useAppSettings = create<AppSettingsState>()(
  persist(
    set => ({
      ...initialSettings,
      setTheme: theme => set({ theme }),
      setFontSize: fontSize => set({ fontSize }),
      setStoreInfo: info => set(state => ({
        storeName: info.storeName ?? state.storeName,
        storeAddress: info.storeAddress ?? state.storeAddress,
        storePhone: info.storePhone ?? state.storePhone,
        storeLogo: info.storeLogo ?? state.storeLogo,
      })),
      setEnabledPaymentMethods: methods => {
        if (methods.length === 0) return;
        set({ enabledPaymentMethods: methods });
      },
      setConfirmBeforeSale: confirmBeforeSale => set({ confirmBeforeSale }),
      reset: () => set(initialSettings),
    }),
    { name: 'pos_app_settings' }
  )
);
