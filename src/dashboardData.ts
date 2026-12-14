import type { Product, Transaction } from './types';
import { db } from './db';
import {
  createDailyBuckets,
  createMonthlyBuckets,
  getCurrentMonthRange,
  getLast12MonthsRange,
  getTodayRange,
  localMonthKey,
  TransactionAccumulator,
  type DateRange,
  type SalesBucket,
} from './dashboardCalculations';

export interface DashboardData {
  todaySales: number;
  monthlySales: number;
  periodSales: number;
  transactionCount: number;
  averageTransaction: number;
  grossProfit: number;
  profitTransactionCount: number;
  incompleteProfitCount: number;
  missingProfitTransactions: { id: string; invoiceNo: string; createdAt: number }[];
  bestSellingProducts: { productId: string; name: string; quantity: number; unit: string }[];
  lowStockProducts: Product[];
  recentTransactions: Transaction[];
  dailySales: SalesBucket[];
  monthlySalesChart: SalesBucket[];
}

async function accumulateRange(range: DateRange, products: Map<string, Product>) {
  const accumulator = new TransactionAccumulator(products);
  await db.transactions
    .where('createdAt')
    .between(range.start, range.endExclusive, true, false)
    .each(transaction => accumulator.add(transaction));
  return accumulator.result();
}

async function sumRevenue(range: DateRange): Promise<number> {
  let revenue = 0;
  await db.transactions
    .where('createdAt')
    .between(range.start, range.endExclusive, true, false)
    .each(transaction => {
      if (!Number.isFinite(transaction.total) || transaction.total < 0) {
        throw new Error(`Nilai transaksi ${transaction.invoiceNo} tidak valid.`);
      }
      revenue += transaction.total;
    });
  return revenue;
}

async function sumRevenueByMonth(range: DateRange): Promise<Map<string, number>> {
  const sales = new Map<string, number>();
  await db.transactions
    .where('createdAt')
    .between(range.start, range.endExclusive, true, false)
    .each(transaction => {
      if (!Number.isFinite(transaction.total) || transaction.total < 0) {
        throw new Error(`Nilai transaksi ${transaction.invoiceNo} tidak valid.`);
      }
      const month = localMonthKey(new Date(transaction.createdAt));
      sales.set(month, (sales.get(month) ?? 0) + transaction.total);
    });
  return sales;
}

export async function getDashboardData(
  range: DateRange,
  now: Date
): Promise<DashboardData> {
  const productRows = await db.products.toArray();
  const products = new Map(productRows.map(product => [product.id, product]));
  const todayRange = getTodayRange(now);
  const monthRange = getCurrentMonthRange(now);
  const twelveMonthRange = getLast12MonthsRange(now);

  const [period, todaySales, monthlySales, monthlySalesMap, recentTransactions] = await Promise.all([
    accumulateRange(range, products),
    sumRevenue(todayRange),
    sumRevenue(monthRange),
    sumRevenueByMonth(twelveMonthRange),
    db.transactions
      .where('createdAt')
      .between(range.start, range.endExclusive, true, false)
      .reverse()
      .limit(5)
      .toArray(),
  ]);

  const lowStockProducts = productRows
    .filter(product => product.stock <= product.lowStockThreshold)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 5);

  return {
    todaySales,
    monthlySales,
    periodSales: period.revenue,
    transactionCount: period.transactionCount,
    averageTransaction: period.transactionCount
      ? period.revenue / period.transactionCount
      : 0,
    grossProfit: period.grossProfit,
    profitTransactionCount: period.profitTransactionCount,
    incompleteProfitCount: period.incompleteProfitCount,
    missingProfitTransactions: period.missingProfitTransactions,
    bestSellingProducts: period.bestSellingProducts,
    lowStockProducts,
    recentTransactions,
    dailySales: createDailyBuckets(range, period.dailySales),
    monthlySalesChart: createMonthlyBuckets(twelveMonthRange, monthlySalesMap),
  };
}
