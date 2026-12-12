export const fmtRp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

export const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

export const roundUp500 = (n: number) => Math.ceil(n / 500) * 500;

export const hitungPersen = (hpp: number, jual: number) => {
  if (hpp <= 0) return 0;
  return ((jual - hpp) / hpp) * 100;
};