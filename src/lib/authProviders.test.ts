import { describe, expect, it } from 'vitest'
import { enabledProviders } from './authProviders'

describe('enabledProviders', () => {
  it('turns on a provider only when both keys are set', () => {
    expect(enabledProviders({})).toEqual([])
    expect(enabledProviders({ AUTH_GITHUB_ID: 'id' })).toEqual([])
    expect(enabledProviders({ AUTH_GITHUB_ID: 'id', AUTH_GITHUB_SECRET: 's' })).toEqual(['github'])
  })

  it('ignores blank values', () => {
    expect(enabledProviders({ AUTH_GOOGLE_ID: ' ', AUTH_GOOGLE_SECRET: 's' })).toEqual([])
  })

  it('can turn on both', () => {
    expect(
      enabledProviders({
        AUTH_GITHUB_ID: 'a',
        AUTH_GITHUB_SECRET: 'b',
        AUTH_GOOGLE_ID: 'c',
        AUTH_GOOGLE_SECRET: 'd',
      }),
    ).toEqual(['github', 'google'])
  })
})
