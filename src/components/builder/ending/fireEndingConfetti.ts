import confetti from 'canvas-confetti'

/** Tir de confettis style Fillout (dispersion multi-couleurs depuis le haut/centre). */
export function fireEndingConfetti(): void {
  try {
    const defaults = {
      startVelocity: 35,
      gravity: 0.9,
      ticks: 220,
      zIndex: 9999,
      // Ne pas désactiver silencieusement : macOS « Réduire les animations » bloquait tout le rendu.
      disableForReducedMotion: false,
    } as const

    // Burst central depuis le haut
    void confetti({
      ...defaults,
      particleCount: 120,
      spread: 80,
      origin: { x: 0.5, y: 0.3 },
    })

    // Renforts latéraux pour un rendu plus dynamique
    window.setTimeout(() => {
      try {
        void confetti({
          ...defaults,
          particleCount: 55,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.35 },
        })
        void confetti({
          ...defaults,
          particleCount: 55,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.35 },
        })
      } catch (err) {
        console.error('[Confetti] lateral burst failed', err)
      }
    }, 180)
  } catch (err) {
    console.error('[Confetti] fireEndingConfetti failed', err)
    throw err
  }
}
