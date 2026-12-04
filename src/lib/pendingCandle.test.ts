import { describe, expect, it } from 'vitest'
import { candleReturnUrl, pendingCandle, withoutPendingCandle } from './pendingCandle'

const IDS = new Set(['luna', 'ftt'])

describe('pending candle', () => {
  it('adds the stone id to the return URL and keeps other params', () => {
    expect(candleReturnUrl('http://localhost:3000/?x=1#top', 'luna')).toBe('/?x=1&light=luna#top')
  })

  it('reads back only known ids', () => {
    expect(pendingCandle('http://localhost:3000/?light=luna', IDS)).toBe('luna')
    expect(pendingCandle('http://localhost:3000/?light=nope', IDS)).toBeNull()
    expect(pendingCandle('http://localhost:3000/', IDS)).toBeNull()
  })

  it('removes the param and nothing else', () => {
    expect(withoutPendingCandle('http://localhost:3000/?x=1&light=luna#top')).toBe('/?x=1#top')
    expect(withoutPendingCandle('http://localhost:3000/?light=luna')).toBe('/')
  })
})
