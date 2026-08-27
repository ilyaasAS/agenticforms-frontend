/**
 * Règles mot de passe alignées sur le backend (SignupRequest / ChangePasswordRequest).
 * Min. 16 caractères, 1 majuscule, 1 chiffre ou caractère spécial.
 */
export function isStrongPassword(password: string): boolean {
  return password.length >= 16
    && /[A-Z]/.test(password)
    && /[\d\W_]/.test(password)
}
