export type Entry = {
  date: string;
  usdt: number;
  etb: number;
  rate: number; // ETB per 1 USDT
  netCashflowUSDT?: number; // optional, default 0
};

export type Computed = Entry & {
  portfolioUSDT: number;
  pnlUSDT: number;
  pnlPct: number;
  equityUSDT: number;
};

export function round(n: number, dp = 2) {
  const f = Math.pow(10, dp);
  return Math.round(n * f) / f;
}

export function portfolioValueUSDT(e: Entry): number {
  return e.usdt + (e.etb / e.rate);
}

export function computeSeries(entries: Entry[]): Computed[] {
  const sorted = [...entries].sort((a,b)=> a.date.localeCompare(b.date));
  let prevEquity = 0;
  return sorted.map((e, i) => {
    const pv = portfolioValueUSDT(e);
    const cf = e.netCashflowUSDT ?? 0;
    const pnl = i === 0 ? 0 : (pv - prevEquity - cf);
    const pnlPct = i === 0 || prevEquity === 0 ? 0 : (pnl / prevEquity) * 100;
    const equity = i === 0 ? pv : prevEquity + pnl + cf;
    prevEquity = pv;
    return { ...e, portfolioUSDT: round(pv, 4), pnlUSDT: round(pnl, 4), pnlPct: round(pnlPct, 4), equityUSDT: round(equity, 4) };
  });
}

export function sum<T>(arr: T[], f: (t: T)=>number): number {
  return arr.reduce((acc, t)=> acc + f(t), 0);
}

export function rangeFilter(d: string, range: '7d'|'30d'|'90d'|'mtd'|'ytd'|'all'): (x: Computed)=>boolean {
  const now = new Date(d);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  let from = new Date(0);
  if (range === '7d') from = new Date(now); from.setDate(now.getDate()-7);
  if (range === '30d') from = new Date(now); from.setDate(now.getDate()-30);
  if (range === '90d') from = new Date(now); from.setDate(now.getDate()-90);
  if (range === 'mtd') from = startOfMonth;
  if (range === 'ytd') from = startOfYear;
  return (x) => range === 'all' ? true : new Date(x.date) >= from && new Date(x.date) <= now;
}

export function aggregate(series: Computed[], asOf: string, range: '7d'|'30d'|'90d'|'mtd'|'ytd'|'all') {
  const f = rangeFilter(asOf, range);
  const s = series.filter(f);
  const pnl = sum(s, x=> x.pnlUSDT);
  const pnlPct = sum(s, x=> x.pnlPct);
  const equity = s.length ? s[s.length-1].equityUSDT : 0;
  return { pnlUSDT: round(pnl, 4), pnlPct: round(pnlPct, 4), equityUSDT: equity };
}