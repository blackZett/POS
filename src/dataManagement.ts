import { db } from './db';
import { AppFontSize, AppTheme, PaymentMethod, useAppSettings } from './appSettings';
import { CashierGridColumns, useDisplaySettings } from './displaySettings';
import {
  AppMeta,
  Category,
  Product,
  Transaction,
  TransactionItem,
  User,
} from './types';

export interface AppBackup {
  format: 'pos-sembako-backup';
  version: 1;
  createdAt: string;
  products: Product[];
  transactions: Transaction[];
  categories: Category[];
  users: User[];
  appMeta: AppMeta[];
  preferences?: AppPreferences;
}

interface AppPreferences {
  theme: AppTheme;
  fontSize: AppFontSize;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeLogo: string;
  enabledPaymentMethods: PaymentMethod[];
  confirmBeforeSale: boolean;
  cashierGridColumns: CashierGridColumns;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string =>
  typeof value === 'string';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function isProduct(value: unknown): value is Product {
  if (!isRecord(value) || !Array.isArray(value.variants)) return false;
  return isString(value.id) &&
    isString(value.name) &&
    isString(value.baseUnit) &&
    isNumber(value.stock) &&
    isNumber(value.costPerBaseUnit) &&
    isNumber(value.lowStockThreshold) &&
    isNumber(value.createdAt) &&
    isNumber(value.updatedAt) &&
    (value.synced === 0 || value.synced === 1) &&
    value.variants.every(variant =>
      isRecord(variant) &&
      isString(variant.id) &&
      isString(variant.name) &&
      isNumber(variant.ratio) &&
      isNumber(variant.price) &&
      isNumber(variant.marginPercent)
    );
}

function isTransactionItem(value: unknown): value is TransactionItem {
  return isRecord(value) &&
    isString(value.productId) &&
    isString(value.variantId) &&
    isString(value.name) &&
    isNumber(value.price) &&
    isNumber(value.qty) &&
    isNumber(value.baseQty) &&
    isString(value.unit) &&
    (
      !('costPerBaseUnitAtSale' in value) ||
      (isNumber(value.costPerBaseUnitAtSale) && value.costPerBaseUnitAtSale >= 0)
    );
}

function isTransaction(value: unknown): value is Transaction {
  return isRecord(value) &&
    isString(value.id) &&
    isString(value.invoiceNo) &&
    Array.isArray(value.items) &&
    value.items.every(isTransactionItem) &&
    isNumber(value.subtotal) &&
    isNumber(value.discount) &&
    isNumber(value.total) &&
    ['cash', 'qris', 'transfer'].includes(String(value.paymentMethod)) &&
    isNumber(value.paidAmount) &&
    isNumber(value.change) &&
    isString(value.cashierId) &&
    isNumber(value.createdAt) &&
    (value.synced === 0 || value.synced === 1);
}

function parseBackup(value: unknown): AppBackup {
  if (
    !isRecord(value) ||
    value.format !== 'pos-sembako-backup' ||
    value.version !== 1 ||
    !Array.isArray(value.products) ||
    !Array.isArray(value.transactions) ||
    !Array.isArray(value.categories) ||
    !Array.isArray(value.users) ||
    (value.appMeta !== undefined && !Array.isArray(value.appMeta))
  ) {
    throw new Error('File bukan backup POS yang valid atau versinya tidak didukung.');
  }

  const appMeta = value.appMeta ?? [];
  const preferences = value.preferences;
  if (
    !value.products.every(isProduct) ||
    !value.transactions.every(isTransaction) ||
    !value.categories.every(category =>
      isRecord(category) && isString(category.id) && isString(category.name)
    ) ||
    !value.users.every(user =>
      isRecord(user) &&
      isString(user.id) &&
      isString(user.name) &&
      (user.role === 'owner' || user.role === 'cashier')
    ) ||
    !appMeta.every(meta => isRecord(meta) && isString(meta.key) && 'value' in meta) ||
    (preferences !== undefined && !isAppPreferences(preferences))
  ) {
    throw new Error('Isi backup tidak lengkap atau memiliki data yang tidak valid.');
  }

  return {
    format: 'pos-sembako-backup',
    version: 1,
    createdAt: isString(value.createdAt) ? value.createdAt : new Date().toISOString(),
    products: value.products,
    transactions: value.transactions,
    categories: value.categories as Category[],
    users: value.users as User[],
    appMeta: appMeta as AppMeta[],
    preferences: preferences as AppPreferences | undefined,
  };
}

function isAppPreferences(value: unknown): value is AppPreferences {
  if (!isRecord(value) || !Array.isArray(value.enabledPaymentMethods)) return false;
  const validLogo = value.storeLogo === '' ||
    (isString(value.storeLogo) &&
      value.storeLogo.length <= 280_000 &&
      /^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(value.storeLogo));
  return ['light', 'dark', 'system'].includes(String(value.theme)) &&
    ['small', 'medium', 'large'].includes(String(value.fontSize)) &&
    isString(value.storeName) &&
    isString(value.storeAddress) &&
    isString(value.storePhone) &&
    validLogo &&
    value.enabledPaymentMethods.length > 0 &&
    value.enabledPaymentMethods.every(method => ['cash', 'qris', 'transfer'].includes(String(method))) &&
    typeof value.confirmBeforeSale === 'boolean' &&
    [1, 2, 3, 4].includes(Number(value.cashierGridColumns));
}

export async function createBackup(): Promise<AppBackup> {
  const settings = useAppSettings.getState();
  const preferences: AppPreferences = {
    theme: settings.theme,
    fontSize: settings.fontSize,
    storeName: settings.storeName,
    storeAddress: settings.storeAddress,
    storePhone: settings.storePhone,
    storeLogo: settings.storeLogo,
    enabledPaymentMethods: settings.enabledPaymentMethods,
    confirmBeforeSale: settings.confirmBeforeSale,
    cashierGridColumns: useDisplaySettings.getState().cashierGridColumns,
  };
  return db.transaction(
    'r',
    db.products,
    db.transactions,
    db.categories,
    db.users,
    db.appMeta,
    async () => {
      const [products, transactions, categories, users, appMeta] = await Promise.all([
        db.products.toArray(),
        db.transactions.toArray(),
        db.categories.toArray(),
        db.users.toArray(),
        db.appMeta.toArray(),
      ]);
      return {
        format: 'pos-sembako-backup',
        version: 1,
        createdAt: new Date().toISOString(),
        products,
        transactions,
        categories,
        users,
        appMeta,
        preferences,
      };
    }
  );
}

export async function restoreBackup(contents: string): Promise<void> {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch {
    throw new Error('File backup bukan JSON yang valid.');
  }
  const backup = parseBackup(value);

  await db.transaction(
    'rw',
    db.products,
    db.transactions,
    db.categories,
    db.users,
    db.appMeta,
    async () => {
      await Promise.all([
        db.products.clear(),
        db.transactions.clear(),
        db.categories.clear(),
        db.users.clear(),
        db.appMeta.clear(),
      ]);
      if (backup.products.length) await db.products.bulkAdd(backup.products);
      if (backup.transactions.length) await db.transactions.bulkAdd(backup.transactions);
      if (backup.categories.length) await db.categories.bulkAdd(backup.categories);
      if (backup.users.length) await db.users.bulkAdd(backup.users);
      if (backup.appMeta.length) await db.appMeta.bulkAdd(backup.appMeta);
      await db.appMeta.put({ key: 'seedComplete', value: true });
    }
  );

  if (backup.preferences) {
    const settings = useAppSettings.getState();
    settings.setTheme(backup.preferences.theme);
    settings.setFontSize(backup.preferences.fontSize);
    settings.setStoreInfo({
      storeName: backup.preferences.storeName,
      storeAddress: backup.preferences.storeAddress,
      storePhone: backup.preferences.storePhone,
      storeLogo: backup.preferences.storeLogo,
    });
    settings.setEnabledPaymentMethods(backup.preferences.enabledPaymentMethods);
    settings.setConfirmBeforeSale(backup.preferences.confirmBeforeSale);
    useDisplaySettings.getState().setCashierGridColumns(backup.preferences.cashierGridColumns);
  }
}

export async function clearApplicationData(): Promise<void> {
  await db.transaction(
    'rw',
    db.products,
    db.transactions,
    db.categories,
    db.users,
    db.appMeta,
    async () => {
      await Promise.all([
        db.products.clear(),
        db.transactions.clear(),
        db.categories.clear(),
        db.users.clear(),
        db.appMeta.clear(),
      ]);
      await db.appMeta.put({ key: 'seedComplete', value: true });
    }
  );
}

function downloadFile(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: unknown): string {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: unknown[][]): void {
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  downloadFile(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}

export async function exportProductsCsv(): Promise<void> {
  const products = await db.products.toArray();
  downloadCsv(`produk-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['ID', 'Nama', 'Satuan dasar', 'Stok', 'HPP per satuan dasar', 'Kategori', 'Varian'],
    ...products.map(product => [
      product.id,
      product.name,
      product.baseUnit,
      product.stock,
      product.costPerBaseUnit,
      product.categoryId ?? '',
      product.variants.map(variant =>
        `${variant.name} (${variant.ratio} ${product.baseUnit}; ${variant.price})`
      ).join('; '),
    ]),
  ]);
}

export async function exportTransactionsCsv(): Promise<void> {
  const transactions = await db.transactions.orderBy('createdAt').toArray();
  downloadCsv(`riwayat-transaksi-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['No. invoice', 'Tanggal', 'Metode pembayaran', 'Nama produk', 'Jumlah', 'Harga satuan', 'Total transaksi'],
    ...transactions.flatMap(transaction => transaction.items.map(item => [
      transaction.invoiceNo,
      new Date(transaction.createdAt).toISOString(),
      transaction.paymentMethod,
      item.name,
      item.qty,
      item.price,
      transaction.total,
    ])),
  ]);
}

export function downloadBackup(backup: AppBackup): void {
  downloadFile(
    `backup-pos-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(backup, null, 2),
    'application/json'
  );
}
