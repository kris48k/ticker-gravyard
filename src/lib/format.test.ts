import { describe, expect, it } from 'vitest'
import { wrapLines } from './format'

describe('wrapLines', () => {
  it('wraps on word boundaries', () => {
    expect(wrapLines('aaa bbb ccc', 7, 5)).toEqual(['aaa bbb', 'ccc'])
  })

  it('cuts extra lines with an ellipsis', () => {
    const out = wrapLines('one two three four five six', 8, 2)
    expect(out).toHaveLength(2)
    expect(out[1].endsWith('…')).toBe(true)
  })

  it('returns nothing for empty text', () => {
    expect(wrapLines('', 10, 2)).toEqual([])
  })
})
