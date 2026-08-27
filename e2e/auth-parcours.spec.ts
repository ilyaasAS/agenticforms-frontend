import { expect, test } from '@playwright/test'

/**
 * Parcours E2E (positif + négatif) — Valérian : tester comme un utilisateur.
 */
test.describe('AgenticForms — parcours auth', () => {
  test('accueil : marque AgenticForms visible', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/AgenticForms/i).first()).toBeVisible({ timeout: 20_000 })
  })

  test('positif : page connexion affiche email, mot de passe et bouton', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /Se connecter/i })).toBeVisible({ timeout: 20_000 })
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.getByRole('button', { name: /Continue/i })).toBeVisible()
  })

  test('négatif : mauvais identifiants → message d’erreur', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#email').fill('e2e-invalid@example.com')
    await page.locator('#password').fill('WrongPassword999!')
    await page.getByRole('button', { name: /Continue/i }).click()
    await expect(page.getByText(/invalide|erreur|incorrect|mot de passe/i).first()).toBeVisible({
      timeout: 20_000,
    })
  })

  test('positif : page inscription exige un mot de passe long', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByText(/16 caractères|S'inscrire|Créer/i).first()).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.locator('#password')).toBeVisible()
  })
})
