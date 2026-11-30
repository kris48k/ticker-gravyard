import { describe, expect, it } from 'vitest'
import type { Death } from '../types'
import { DEATHS, loadDeaths } from './deaths'

const valid: Death = {
  id: 'test',
  name: 'Test',
  symbol: 'TST',
  category: 'crypto',
  birth: '2020-01-01',
  death: '2021-01-01',
  cause: 'testing',
  points: [{ t: 0, p: 1 }],
  peak: 1,
  trough: 0,
  end: 0,
  sources: [],
}

describe('loadDeaths', () => {
  it('keeps valid entries and skips malformed ones', () => {
    const res = loadDeaths([
      valid,
      { id: 'bad', name: 'Bad' }, // missing required fields
      { id: 'nopoints', name: 'NP', symbol: 'NP', category: 'crypto', birth: 'x', death: 'x', cause: 'x', points: [], peak: 1, trough: 0, end: 0, sources: [] },
      'not-an-object',
    ])
    expect(res).toHaveLength(1)
    expect(res[0].id).toBe('test')
  })

  it('returns an empty list for non-array input', () => {
    expect(loadDeaths({})).toEqual([])
    expect(loadDeaths(null)).toEqual([])
  })

  it('ships a 20-30 entry dataset of 100-point curves', () => {
    expect(DEATHS.length).toBeGreaterThanOrEqual(20)
    expect(DEATHS.length).toBeLessThanOrEqual(30)
    for (const d of DEATHS) expect(d.points).toHaveLength(100)
  })
})
