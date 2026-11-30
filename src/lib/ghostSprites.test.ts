import { describe, expect, it } from 'vitest'
import { GHOST_COUNT, ghostIndex, ghostSrc } from './ghostSprites'

describe('ghost sprites', () => {
  it('picks a stable index in range', () => {
    for (const id of ['luna', 'ftt', 'mine', 'a', '']) {
      const i = ghostIndex(id)
      expect(i).toBe(ghostIndex(id))
      expect(i).toBeGreaterThanOrEqual(0)
      expect(i).toBeLessThan(GHOST_COUNT)
    }
  })

  it('uses most of the sheet across the dataset ids', () => {
    const ids = ['luna','ust','anc','mir','cel','vgx','ftt','titan','sfm','bcc','axs','time','iron','squid','ene','wcom','leh','bsc','wm','bbby','shld','ek','gme','amc']
    expect(new Set(ids.map(ghostIndex)).size).toBeGreaterThanOrEqual(15)
  })

  it('builds a padded file path', () => {
    expect(ghostSrc(3)).toMatch(/ghosts\/ghost-03\.png$/)
    expect(ghostSrc(27)).toMatch(/ghosts\/ghost-27\.png$/)
  })
})
