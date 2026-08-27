import { describe, expect, it } from 'vitest'
import { publicFormUrl } from './publicFormApi'

describe('publicFormUrl', () => {
  it('construit /t/{id} avec un fallback local sans window origin', () => {
    expect(publicFormUrl(42)).toMatch(/\/t\/42$/)
  })
})
