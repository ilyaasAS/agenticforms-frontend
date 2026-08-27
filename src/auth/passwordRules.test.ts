import { describe, expect, it } from 'vitest'
import { isStrongPassword } from './passwordRules'

describe('isStrongPassword', () => {
  it('accepte un mot de passe conforme (≥16, majuscule, chiffre/spécial)', () => {
    expect(isStrongPassword('StrongP@ssword16!')).toBe(true)
    expect(isStrongPassword('Abcdefghijklmno1')).toBe(true)
  })

  it('refuse trop court', () => {
    expect(isStrongPassword('Short1A!')).toBe(false)
  })

  it('refuse sans majuscule', () => {
    expect(isStrongPassword('strongpassword16!')).toBe(false)
  })

  it('refuse sans chiffre ni caractère spécial', () => {
    expect(isStrongPassword('StrongPasswordXX')).toBe(false)
  })

  it('accepte un mot de passe contenant -- (littéral, pas du SQL)', () => {
    expect(isStrongPassword('ValidPass16!--xx')).toBe(true)
  })
})
