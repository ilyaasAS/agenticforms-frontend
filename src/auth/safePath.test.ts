import { describe, expect, it } from 'vitest'
import { safeInternalPath } from './safePath'

describe('safeInternalPath', () => {
  it('garde un chemin interne relatif', () => {
    expect(safeInternalPath('/dashboard')).toBe('/dashboard')
    expect(safeInternalPath('/t/42')).toBe('/t/42')
  })

  it('refuse les open redirects', () => {
    expect(safeInternalPath('https://evil.com')).toBe('/dashboard')
    expect(safeInternalPath('//evil.com')).toBe('/dashboard')
    expect(safeInternalPath('/\\evil')).toBe('/dashboard')
  })

  it('utilise le fallback si vide', () => {
    expect(safeInternalPath(null)).toBe('/dashboard')
    expect(safeInternalPath('', '/login')).toBe('/login')
  })
})
