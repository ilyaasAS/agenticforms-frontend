import { describe, expect, it } from 'vitest'
import {
  coerceExternalCandidate,
  isExternalFormUrl,
  resolveInternalFormPath,
  validateExternalUrl,
} from './navigateFormStep'

describe('navigateFormStep helpers', () => {
  it('coerceExternalCandidate ajoute https:// aux domaines', () => {
    expect(coerceExternalCandidate('forms.google.com/xyz')).toBe('https://forms.google.com/xyz')
    expect(coerceExternalCandidate('/t/42')).toBe('/t/42')
    expect(coerceExternalCandidate('https://ok.com')).toBe('https://ok.com')
  })

  it('isExternalFormUrl détecte http(s)', () => {
    expect(isExternalFormUrl('https://example.com')).toBe(true)
    expect(isExternalFormUrl('/dashboard')).toBe(false)
  })

  it('validateExternalUrl refuse javascript:', () => {
    const result = validateExternalUrl('javascript:alert(1)')
    expect(result.ok).toBe(false)
  })

  it('validateExternalUrl accepte https', () => {
    const result = validateExternalUrl('https://example.com/path')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.url).toContain('https://example.com')
    }
  })

  it('resolveInternalFormPath mappe un id numérique vers /t/{id}', () => {
    expect(resolveInternalFormPath('42')).toEqual({ ok: true, path: '/t/42' })
    expect(resolveInternalFormPath('form:7')).toEqual({ ok: true, path: '/t/7' })
  })
})
