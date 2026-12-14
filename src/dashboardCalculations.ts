import type { Product, Transaction } from './types';

export type DashboardDateFilter =
  | 'today'
  | 'yesterday'
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'previousMonth'
  | 'custom';

export interface DateRange {
  start: number;
  endExclusive: number;
}

export interface MissingProfitTransaction {
  id: string;
  invoiceNo: string;
  createdAt: number;
}

export interface BestSellingProduct {
  productId: string;
  name: string;
  quantity: number;
  unit: string;
}

export interface TransactionAggregate {
  revenue: number;
  transactionCount: number;
  grossProfit: number;
  profitTransactionCount: number;
  incompleteProfitCount: number;
  missingProfitTransactions: MissingProfitTransaction[];
  bestSellingProducts: BestSellingProduct[];
  dailySales: Map<string, number>;
  monthlySales: Map<string, number>;
}

export interface SalesBucket {
  key: string;
  label: string;
  shortLabel: string;
  sales: number;
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function localMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDateInput(date: Date): string {
  return localDateKey(date);
}

function parseDateInput(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error('Pilih tanggal mulai dan akhir yang valid.');
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (localDateKey(date) !== value) {
    throw new Error('Pilih tanggal mulai dan akhir yang valid.');
  }
  return date;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function getDateRange(
  filter: DashboardDateFilter,
  customStart: string,
  customEnd: string,
  now: Date = new Date()
): DateRange {
  const today = startOfLocalDay(now);
  let start: Date;
  let endExclusive: Date;

  switch (filter) {
    case 'today':
      start = today;
      endExclusive = addDays(today, 1);
      break;
    case 'yesterday':
      start = addDays(today, -1);
      endExclusive = today;
      break;
    case 'last7days':
      start = addDays(today, -6);
      endExclusive = addDays(today, 1);
      break;
    case 'last30days':
      start = addDays(today, -29);
      endExclusive = addDays(today, 1);
      break;
    case 'thisMonth':
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      endExclusive = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      break;
    case 'previousMonth':
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      endExclusive = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    case 'custom': {
      start = parseDateInput(customStart);
      const inclusiveEnd = parseDateInput(customEnd);
      if (inclusiveEnd < start) {
        throw new Error('Tanggal akhir tidak boleh sebelum tanggal mulai.');
      }
      endExclusive = addDays(inclusiveEnd, 1);
      break;
    }
  }

  return { start: start.getTime(), endExclusive: endExclusive.getTime() };
}

export function getTodayRange(now: Date = new Date()): DateRange {
  const start = startOfLocalDay(now);
  return { start: start.getTime(), endExclusive: addDays(start, 1).getTime() };
}

export function getCurrentMonthRange(now: Date = new Date()): DateRange {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    start: start.getTime(),
    endExclusive: new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(),
  };
}

export function getLast12MonthsRange(now: Date = new Date()): DateRange {
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return {
    start: start.getTime(),
    endExclusive: new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(),
  };
}

export function createDailyBuckets(
  range: DateRange,
  salesByDay: Map<string, number>
): SalesBucket[] {
  const buckets: SalesBucket[] = [];
  for (
    let day = new Date(range.start);
    day.getTime() < range.endExclusive;
    day = addDays(day, 1)
  ) {
    const key = localDateKey(day);
    buckets.push({
      key,
      label: day.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      shortLabel: String(day.getDate()),
      sales: salesByDay.get(key) ?? 0,
    });
  }
  return buckets;
}

export function createMonthlyBuckets(
  range: DateRange,
  salesByMonth: Map<string, number>
): SalesBucket[] {
  const buckets: SalesBucket[] = [];
  for (
    let month = new Date(range.start);
    month.getTime() < range.endExclusive;
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  ) {
    const key = localMonthKey(month);
    buckets.push({
      key,
      label: month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      shortLabel: month.toLocaleDateString('id-ID', { month: 'short' }),
      sales: salesByMonth.get(key) ?? 0,
    });
  }
  return buckets;
}

export class TransactionAccumulator {
  private revenue = 0;
  private transactionCount = 0;
  private grossProfit = 0;
  private profitTransactionCount = 0;
  private incompleteProfitCount = 0;
  private readonly missingProfitTransactions: MissingProfitTransaction[] = [];
  private readonly soldProducts = new Map<string, BestSellingProduct>();
  private readonly dailySales = new Map<string, number>();
  private readonly monthlySales = new Map<string, number>();

  constructor(private readonly products: Map<string, Product>) {}

  add(transaction: Transaction): void {
    if (!Number.isFinite(transaction.total) || transaction.total < 0) {
      throw new Error(`Nilai transaksi ${transaction.invoiceNo} tidak valid.`);
    }

    this.revenue += transaction.total;
    this.transactionCount += 1;
    const createdAt = new Date(transaction.createdAt);
    const dayKey = localDateKey(createdAt);
    const monthKey = localMonthKey(createdAt);
    this.dailySales.set(dayKey, (this.dailySales.get(dayKey) ?? 0) + transaction.total);
    this.monthlySales.set(monthKey, (this.monthlySales.get(monthKey) ?? 0) + transaction.total);

    if (transaction.items.length === 0) {
      this.markProfitIncomplete(transaction);
      return;
    }

    let transactionProfit = 0;
    let hasHistoricalCost = true;

    for (const item of transaction.items) {
      if (
        !Number.isFinite(item.price) ||
        item.price < 0 ||
        !Number.isFinite(item.qty) ||
        item.qty <= 0 ||
        !Number.isFinite(item.baseQty) ||
        item.baseQty <= 0
      ) {
        throw new Error(`Item transaksi ${transaction.invoiceNo} tidak valid.`);
      }

      const soldQuantity = item.baseQty * item.qty;
      if (!Number.isFinite(soldQuantity)) {
        throw new Error(`Jumlah item transaksi ${transaction.invoiceNo} tidak valid.`);
      }
      const product = this.products.get(item.productId);
      const existing = this.soldProducts.get(item.productId);
      this.soldProducts.set(item.productId, {
        productId: item.productId,
        name: product?.name ?? existing?.name ?? item.name,
        quantity: (existing?.quantity ?? 0) + soldQuantity,
        unit: product?.baseUnit ?? existing?.unit ?? item.unit,
      });

      const itemRevenue = item.price * item.qty;
      if (!Number.isFinite(itemRevenue)) {
        throw new Error(`Nilai item transaksi ${transaction.invoiceNo} tidak valid.`);
      }

      const unitCost = item.costPerBaseUnitAtSale;
      if (typeof unitCost !== 'number' || !Number.isFinite(unitCost) || unitCost < 0) {
        hasHistoricalCost = false;
        continue;
      }

      const itemCost = unitCost * item.baseQty * item.qty;
      if (!Number.isFinite(itemCost)) {
        throw new Error(`HPP item transaksi ${transaction.invoiceNo} tidak valid.`);
      }
      transactionProfit += itemRevenue - itemCost;
    }

    if (hasHistoricalCost) {
      this.grossProfit += transactionProfit;
      this.profitTransactionCount += 1;
    } else {
      this.markProfitIncomplete(transaction);
    }
  }

  result(): TransactionAggregate {
    return {
      revenue: this.revenue,
      transactionCount: this.transactionCount,
      grossProfit: this.grossProfit,
      profitTransactionCount: this.profitTransactionCount,
      incompleteProfitCount: this.incompleteProfitCount,
      missingProfitTransactions: [...this.missingProfitTransactions],
      bestSellingProducts: [...this.soldProducts.values()]
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5),
      dailySales: new Map(this.dailySales),
      monthlySales: new Map(this.monthlySales),
    };
  }

  private markProfitIncomplete(transaction: Transaction): void {
    this.incompleteProfitCount += 1;
    if (this.missingProfitTransactions.length < 5) {
      this.missingProfitTransactions.push({
        id: transaction.id,
        invoiceNo: transaction.invoiceNo,
        createdAt: transaction.createdAt,
      });
    }
  }
}
