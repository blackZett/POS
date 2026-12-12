import Dexie, { Table } from 'dexie';
import { Product, Transaction, Category, User, AppMeta } from './types';

class PosDB extends Dexie {
  products!: Table<Product, string>;
  transactions!: Table<Transaction, string>;
  categories!: Table<Category, string>;
  users!: Table<User, string>;
  appMeta!: Table<AppMeta, string>;

  constructor() {
    super('pos_db');
    this.version(1).stores({
      products: 'id, name, barcode, categoryId, updatedAt',
      transactions: 'id, invoiceNo, createdAt, synced',
      categories: 'id, name',
      users: 'id',
    });
    // Versi 2: Hapus barcode (karena sekarang via varian), tambah index untuk nested variants
    this.version(2).stores({
      products: 'id, name, categoryId, updatedAt',
      transactions: 'id, invoiceNo, createdAt, synced',
      categories: 'id, name',
      users: 'id',
    });
    this.version(3).stores({
      products: 'id, name, categoryId, updatedAt',
      transactions: 'id, invoiceNo, createdAt, synced',
      categories: 'id, name',
      users: 'id',
      appMeta: 'key',
    });
  }
}

export const db = new PosDB();