import { describe, it, expect } from 'vitest'
import { computeSeries, portfolioValueUSDT, aggregate, Entry } from './pnl'

describe('portfolioValueUSDT', () => {
  it('converts ETB to USDT by dividing by rate', () => {
    expect(portfolioValueUSDT({ date: '2025-08-08', usdt: 100, etb: 1000, rate: 50 })).toBeCloseTo(120, 6)
  })
})

describe('computeSeries', () => {
  it('first day pnl is 0 and equity equals portfolio value', () => {
    const s = computeSeries([{ date: '2025-08-08', usdt: 100, etb: 1000, rate: 50 }])
    expect(s[0].pnlUSDT).toBe(0)
    expect(s[0].equityUSDT).toBeCloseTo(s[0].portfolioUSDT, 6)
  })

  it('pnl equals delta of portfolio minus cashflow', () => {
    const data: Entry[] = [
      { date: '2025-08-08', usdt: 100, etb: 1000, rate: 50 },
      { date: '2025-08-09', usdt: 110, etb: 1000, rate: 50, netCashflowUSDT: 5 }
    ]
    const s = computeSeries(data)
    const delta = s[1].portfolioUSDT - s[0].portfolioUSDT - 5
    expect(s[1].pnlUSDT).toBeCloseTo(delta, 6)
  })
})

describe('aggregate', () => {
  it('aggregates over 7d window', () => {
    const s = computeSeries([
      { date: '2025-08-01', usdt: 100, etb: 0, rate: 50 },
      { date: '2025-08-05', usdt: 105, etb: 0, rate: 50 },
      { date: '2025-08-09', usdt: 110, etb: 0, rate: 50 }
    ])
    const a = aggregate(s, '2025-08-09', '7d')
    expect(a.pnlUSDT).toBeGreaterThan(0)
  })
})