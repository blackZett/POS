import { db } from './db';
import { Category, Product } from './types';
const uid = () => crypto.randomUUID();

export async function seedIfEmpty() {
  await db.transaction(
    'rw',
    db.products,
    db.categories,
    db.users,
    db.appMeta,
    async () => {
      const [productCount, categoryCount, seedMarker] = await Promise.all([
        db.products.count(),
        db.categories.count(),
        db.appMeta.get('seedComplete')
      ]);

      if (seedMarker) return;
      if (productCount > 0 || categoryCount > 0) {
        await db.appMeta.put({ key: 'seedComplete', value: true });
        return;
      }

      const now = Date.now();
      const cats: Category[] = ['Beras', 'Minyak', 'Gula', 'Telur', 'Tepung', 'Bumbu', 'Minuman', 'Lain-lain']
        .map(name => ({ id: uid(), name }));
      await db.categories.bulkAdd(cats);
      const catId = (name: string) => cats.find(category => category.name === name)!.id;

      const tapioka: Product = {
        id: uid(), name: 'Tapioka', baseUnit: 'kg', stock: 25, costPerBaseUnit: 20100, categoryId: catId('Tepung'),
        lowStockThreshold: 5, createdAt: now, updatedAt: now, synced: 0,
        variants: [
          { id: uid(), name: '1 Bal', ratio: 25, price: 510000, marginPercent: 1.49 },
          { id: uid(), name: '1 kg', ratio: 1, price: 22000, marginPercent: 9.45 },
          { id: uid(), name: '1/2 kg', ratio: 0.5, price: 11000, marginPercent: 9.45 },
          { id: uid(), name: '1/4 kg', ratio: 0.25, price: 6000, marginPercent: 19.40 },
        ]
      };

      const kopi: Product = {
        id: uid(), name: 'Kapal Api', baseUnit: 'saset', stock: 120, costPerBaseUnit: 1417, categoryId: catId('Minuman'),
        lowStockThreshold: 20, createdAt: now, updatedAt: now, synced: 0,
        variants: [
          { id: uid(), name: '1 Dus', ratio: 120, price: 170000, marginPercent: -0.01 },
          { id: uid(), name: '1 Renceng', ratio: 10, price: 18000, marginPercent: 27.03 },
          { id: uid(), name: '1 Saset', ratio: 1, price: 2000, marginPercent: 41.14 },
        ]
      };

      await db.products.bulkAdd([tapioka, kopi]);
      await db.users.add({ id: uid(), name: 'Owner', role: 'owner' });
      await db.appMeta.put({ key: 'seedComplete', value: true });
    }
  );
}