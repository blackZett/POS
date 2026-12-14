import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import {
  AlertTriangle,
  BarChart3,
  CircleDollarSign,
  Package,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { fmtDate, fmtRp } from './format';
import {
  formatDateInput,
  getDateRange,
  type DashboardDateFilter,
} from './dashboardCalculations';
import { getDashboardData, type DashboardData } from './dashboardData';
import type { Transaction } from './types';
import './Dashboard.css';

const dateFilters: { value: DashboardDateFilter; label: string }[] = [
  { value: 'today', label: 'Hari ini' },
  { value: 'yesterday', label: 'Kemarin' },
  { value: 'last7days', label: '7 hari terakhir' },
  { value: 'last30days', label: '30 hari terakhir' },
  { value: 'thisMonth', label: 'Bulan ini' },
  { value: 'previousMonth', label: 'Bulan sebelumnya' },
  { value: 'custom', label: 'Rentang khusus' },
];

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof CircleDollarSign;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <article className="dashboard-metric">
      <div className="dashboard-metric-icon"><Icon size={18} aria-hidden="true" /></div>
      <p className="dashboard-metric-label">{label}</p>
      <p className="dashboard-metric-value">{value}</p>
      {detail && <p className="dashboard-metric-detail">{detail}</p>}
    </article>
  );
}

function SalesChart({
  title,
  buckets,
  monthly = false,
}: {
  title: string;
  buckets: DashboardData['dailySales'];
  monthly?: boolean;
}) {
  const maximum = Math.max(0, ...buckets.map(bucket => bucket.sales));
  const labelInterval = monthly ? 2 : buckets.length > 10 ? 5 : 1;
  const label = buckets.map(bucket => `${bucket.label}: ${fmtRp(bucket.sales)}`).join(', ');

  return (
    <section className="dashboard-panel">
      <h2 className="dashboard-panel-title"><BarChart3 size={18} aria-hidden="true" />{title}</h2>
      {buckets.length === 0 ? (
        <p className="dashboard-empty">Belum ada data untuk ditampilkan.</p>
      ) : (
        <div className="dashboard-chart-scroll">
          <div
            className="dashboard-chart"
            role="img"
            aria-label={`${title}. ${label}`}
            style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(28px, 1fr))` }}
          >
            {buckets.map((bucket, index) => {
              const showLabel = index % labelInterval === 0 || index === buckets.length - 1;
              const height = maximum > 0 ? Math.max(2, (bucket.sales / maximum) * 100) : 0;
              return (
                <div className="dashboard-chart-column" key={bucket.key} title={`${bucket.label}: ${fmtRp(bucket.sales)}`}>
                  <div className="dashboard-chart-track">
                    <div className="dashboard-chart-bar" style={{ height: `${height}%` }} />
                  </div>
                  <span className="dashboard-chart-label">{showLabel ? bucket.label : ''}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function transactionCountLabel(data: DashboardData): string {
  return `${data.profitTransactionCount} dari ${data.transactionCount} transaksi memiliki HPP historis`;
}

export default function Dashboard() {
  const today = formatDateInput(new Date());
  const [filter, setFilter] = useState<DashboardDateFilter>('today');
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let range;
    try {
      range = getDateRange(filter, customStart, customEnd);
    } catch (rangeError) {
      setData(null);
      setLoading(false);
      setError(rangeError instanceof Error ? rangeError.message : 'Rentang tanggal tidak valid.');
      return;
    }

    setData(null);
    setLoading(true);
    setError(null);
    const subscription = liveQuery(() => getDashboardData(range, new Date())).subscribe({
      next: result => {
        setData(result);
        setLoading(false);
      },
      error: queryError => {
        setData(null);
        setLoading(false);
        setError(queryError instanceof Error ? queryError.message : 'Data dashboard gagal dimuat.');
      },
    });

    return () => subscription.unsubscribe();
  }, [filter, customStart, customEnd]);

  return (
    <div className="page-container dashboard-page">
      <header className="header">
        <div>
          <h1 className="header-title">Dashboard</h1>
          <p className="header-subtitle">Ringkasan usaha</p>
        </div>
      </header>

      <div className="scroll-area dashboard-scroll">
        <section className="dashboard-filter" aria-label="Filter tanggal dashboard">
          <label htmlFor="dashboard-date-filter">Periode laporan</label>
          <select
            id="dashboard-date-filter"
            className="form-select dashboard-filter-select"
            value={filter}
            onChange={event => {
              const selectedFilter = dateFilters.find(option => option.value === event.target.value);
              if (selectedFilter) setFilter(selectedFilter.value);
            }}
          >
            {dateFilters.map(option => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {filter === 'custom' && (
            <div className="dashboard-date-fields">
              <label>
                Mulai
                <input
                  type="date"
                  className="form-input"
                  value={customStart}
                  onChange={event => setCustomStart(event.target.value)}
                />
              </label>
              <label>
                Sampai
                <input
                  type="date"
                  className="form-input"
                  value={customEnd}
                  onChange={event => setCustomEnd(event.target.value)}
                />
              </label>
            </div>
          )}
        </section>

        {error && <p className="dashboard-error" role="alert">{error}</p>}
        {loading && <p className="dashboard-loading" role="status">Memuat analitik usaha…</p>}
        {!loading && !error && data && (
          <>
            <section className="dashboard-metrics" aria-label="Ringkasan penjualan">
              <MetricCard icon={CircleDollarSign} label="Penjualan hari ini" value={fmtRp(data.todaySales)} />
              <MetricCard icon={TrendingUp} label="Penjualan bulan ini" value={fmtRp(data.monthlySales)} />
              <MetricCard
                icon={CircleDollarSign}
                label="Penjualan periode"
                value={fmtRp(data.periodSales)}
              />
              <MetricCard
                icon={ReceiptText}
                label="Total transaksi"
                value={data.transactionCount.toLocaleString('id-ID')}
                detail="sesuai periode terpilih"
              />
              <MetricCard
                icon={CircleDollarSign}
                label="Rata-rata transaksi"
                value={fmtRp(data.averageTransaction)}
              />
              <MetricCard
                icon={TrendingUp}
                label="Laba kotor (data lengkap)"
                value={data.profitTransactionCount > 0 ? fmtRp(data.grossProfit) : '—'}
                detail={transactionCountLabel(data)}
              />
            </section>

            {data.incompleteProfitCount > 0 && (
              <section className="dashboard-panel dashboard-warning" role="status">
                <h2 className="dashboard-panel-title">
                  <AlertTriangle size={18} aria-hidden="true" />
                  HPP historis belum tersedia
                </h2>
                <p>
                  Laba kotor tidak memasukkan {data.incompleteProfitCount} transaksi tanpa HPP historis.
                  Data biaya produk saat ini tidak digunakan untuk memperkirakan laba transaksi lama.
                </p>
                <div className="dashboard-missing-list">
                  {data.missingProfitTransactions.map(transaction => (
                    <span key={transaction.id}>
                      {transaction.invoiceNo} · {fmtDate(transaction.createdAt)}
                    </span>
                  ))}
                  {data.incompleteProfitCount > data.missingProfitTransactions.length && (
                    <span>
                      dan {data.incompleteProfitCount - data.missingProfitTransactions.length} transaksi lainnya
                    </span>
                  )}
                </div>
              </section>
            )}

            <SalesChart title="Penjualan harian · periode terpilih" buckets={data.dailySales} />
            <SalesChart title="Penjualan bulanan · 12 bulan terakhir" buckets={data.monthlySalesChart} monthly />

            <section className="dashboard-two-column">
              <div className="dashboard-panel">
                <h2 className="dashboard-panel-title"><Package size={18} aria-hidden="true" />Produk terlaris</h2>
                {data.bestSellingProducts.length === 0 ? (
                  <p className="dashboard-empty">Belum ada penjualan pada periode ini.</p>
                ) : (
                  <ol className="dashboard-list">
                    {data.bestSellingProducts.map((item, index) => (
                      <li key={item.productId}>
                        <span className="dashboard-rank">{index + 1}</span>
                        <span className="dashboard-list-name">{item.name}</span>
                        <strong>{item.quantity.toLocaleString('id-ID')} {item.unit}</strong>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="dashboard-panel">
                <h2 className="dashboard-panel-title"><AlertTriangle size={18} aria-hidden="true" />Stok menipis</h2>
                {data.lowStockProducts.length === 0 ? (
                  <p className="dashboard-empty">Tidak ada produk di bawah batas stok.</p>
                ) : (
                  <ul className="dashboard-list">
                    {data.lowStockProducts.map(product => (
                      <li key={product.id}>
                        <span className="dashboard-list-name">{product.name}</span>
                        <strong className="dashboard-low-stock">
                          {product.stock.toLocaleString('id-ID')} / {product.lowStockThreshold.toLocaleString('id-ID')} {product.baseUnit}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="dashboard-panel">
              <h2 className="dashboard-panel-title"><ReceiptText size={18} aria-hidden="true" />Transaksi terbaru</h2>
              {data.recentTransactions.length === 0 ? (
                <p className="dashboard-empty">Belum ada transaksi pada periode ini.</p>
              ) : (
                <ul className="dashboard-list dashboard-recent-list">
                  {data.recentTransactions.map((transaction: Transaction) => (
                    <li key={transaction.id}>
                      <span className="dashboard-list-name">
                        <strong>{transaction.invoiceNo}</strong>
                        <small>{fmtDate(transaction.createdAt)}</small>
                      </span>
                      <strong>{fmtRp(transaction.total)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
