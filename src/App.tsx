import React, { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts'
import { computeSeries, aggregate, Entry } from './lib/pnl'

type Form = { date: string; usdt: string; etb: string; rate: string; netCashflowUSDT: string }

function useLocalStorage<T>(key: string, initial: T) {
  const [val, setVal] = useState<T>(() => {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) as T : initial
  })
  React.useEffect(()=> { localStorage.setItem(key, JSON.stringify(val)) }, [key, val])
  return [val, setVal] as const
}

export default function App() {
  const today = new Date().toISOString().slice(0,10)
  const [entries, setEntries] = useLocalStorage<Entry[]>('entries', [])
  const [form, setForm] = useState<Form>({ date: today, usdt: '', etb: '', rate: '', netCashflowUSDT: '0' })

  const series = useMemo(()=> computeSeries(entries), [entries])

  const add = () => {
    const e: Entry = {
      date: form.date,
      usdt: parseFloat(form.usdt || '0'),
      etb: parseFloat(form.etb || '0'),
      rate: parseFloat(form.rate || '1'),
      netCashflowUSDT: parseFloat(form.netCashflowUSDT || '0'),
    }
    setEntries(prev => {
      const filtered = prev.filter(x=> x.date !== e.date)
      return [...filtered, e]
    })
    setForm({ ...form, usdt: '', etb: '', rate: '', netCashflowUSDT: '0' })
  }

  const remove = (d: string) => setEntries(prev => prev.filter(x=> x.date !== d))

  const asOf = entries.length ? entries.reduce((a,b)=> a.date > b.date ? a : b).date : today
  const kpis = {
    d7: aggregate(series, asOf, '7d'),
    d30: aggregate(series, asOf, '30d'),
    mtd: aggregate(series, asOf, 'mtd'),
    ytd: aggregate(series, asOf, 'ytd'),
    all: aggregate(series, asOf, 'all'),
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">P2P Binance PnL</h1>
          <button className="btn btn-primary rounded-2xl" onClick={()=> downloadCSV(entries)}>Export CSV</button>
        </header>

        <section className="grid md:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Add Daily Snapshot</h2>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date" type="date" value={form.date} onChange={v=> setForm(f=> ({...f, date: v}))}/>
              <Field label="USDT Balance" type="number" value={form.usdt} onChange={v=> setForm(f=> ({...f, usdt: v}))}/>
              <Field label="ETB Balance" type="number" value={form.etb} onChange={v=> setForm(f=> ({...f, etb: v}))}/>
              <Field label="ETB/USDT Rate" type="number" value={form.rate} onChange={v=> setForm(f=> ({...f, rate: v}))}/>
              <Field label="Net Cashflow (USDT)" type="number" value={form.netCashflowUSDT} onChange={v=> setForm(f=> ({...f, netCashflowUSDT: v}))}/>
            </div>
            <div className="mt-4 flex gap-3">
              <button className="btn btn-primary rounded-2xl" onClick={add}>Save</button>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold mb-4">KPIs</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
              <KPI title="7D PnL" value={`${kpis.d7.pnlUSDT} USDT`} />
              <KPI title="30D PnL" value={`${kpis.d30.pnlUSDT} USDT`} />
              <KPI title="MTD PnL" value={`${kpis.mtd.pnlUSDT} USDT`} />
              <KPI title="YTD PnL" value={`${kpis.ytd.pnlUSDT} USDT`} />
              <KPI title="All-time PnL" value={`${kpis.all.pnlUSDT} USDT`} />
            </div>
          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-6 mt-6">
          <div className="card p-6 md:col-span-2">
            <h2 className="font-semibold mb-4">Equity Curve</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date"/>
                  <YAxis />
                  <Tooltip/>
                  <Line type="monotone" dataKey="equityUSDT" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Daily PnL</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date"/>
                  <YAxis />
                  <Tooltip/>
                  <Bar dataKey="pnlUSDT" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="card p-6 mt-6">
          <h2 className="font-semibold mb-4">Entries</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-300/80">
              <tr><th className="py-1">Date</th><th>USDT</th><th>ETB</th><th>Rate</th><th>Cashflow USDT</th><th>Portfolio USDT</th><th>PnL USDT</th><th></th></tr>
            </thead>
            <tbody>
              {series.map(r => (
                <tr key={r.date} className="border-t border-white/10">
                  <td className="py-2">{r.date}</td>
                  <td>{r.usdt}</td>
                  <td>{r.etb}</td>
                  <td>{r.rate}</td>
                  <td>{r.netCashflowUSDT ?? 0}</td>
                  <td>{r.portfolioUSDT}</td>
                  <td className={r.pnlUSDT>=0 ? 'text-emerald-400' : 'text-rose-400'}>{r.pnlUSDT}</td>
                  <td><button className="text-rose-400" onClick={()=> remove(r.date)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}

function Field({ label, type, value, onChange }: { label: string; type: string; value: string; onChange: (v: string)=>void }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="text-slate-300/80">{label}</span>
      <input className="input" type={type} value={value} onChange={(e)=> onChange(e.target.value)} />
    </label>
  )
}

function KPI({ title, value }: { title: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="text-xs text-slate-300/80">{title}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  )
}

function downloadCSV(entries: Entry[]) {
  const headers = ['date','usdt','etb','rate','netCashflowUSDT']
  const rows = entries.map(e=> headers.map(h=> (e as any)[h]))
  const csv = [headers.join(','), *[row for row in rows]].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'pnl-entries.csv'
  a.click()
  URL.revokeObjectURL(url)
}