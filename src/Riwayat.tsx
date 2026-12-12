import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { fmtRp, fmtDate } from './format';
import './Riwayat.css';

export default function Riwayat() {
  const trxs = useLiveQuery(() => db.transactions.orderBy('createdAt').reverse().toArray(), []);

  return (
    <div className="page-container">
      <header className="header">
        <h1 className="header-title">Riwayat</h1>
        <p className="header-subtitle">{trxs?.length ?? 0} transaksi</p>
      </header>
      <div className="scroll-area history-list">
        {trxs?.length === 0 && <p className="empty-state">Belum ada transaksi</p>}
        {trxs?.map(t => (
          <div key={t.id} className="list-item history-item">
            <div className="history-item-header">
              <div>
                <p className="font-semibold text-sm">{t.invoiceNo}</p>
                <p className="text-xs text-gray-500">{fmtDate(t.createdAt)}</p>
              </div>
              <p className="font-bold text-green-700 text-sm">{fmtRp(t.total)}</p>
            </div>
            <p className="text-xs text-gray-500 history-item-detail">
              {t.items.length} item · {t.paymentMethod.toUpperCase()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}