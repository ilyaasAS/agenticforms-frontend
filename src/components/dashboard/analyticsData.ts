export type FormAnalytics = {
  formId: number
  formTitle: string
  totalResponses: number
  lastSubmission: string
  sentiment: 'Positif' | 'Neutre' | 'Négatif'
  sentimentScore: number
  globalSummary: string
  trends: string[]
}

export type FormResponse = {
  id: number
  formId: number
  submittedAt: string
  preview: string
  sentiment: 'Positif' | 'Neutre' | 'Négatif'
}

export const formAnalyticsList: FormAnalytics[] = [
  {
    formId: 1,
    formTitle: 'Formulaire de Satisfaction',
    totalResponses: 24,
    lastSubmission: 'Il y a 5 min',
    sentiment: 'Positif',
    sentimentScore: 82,
    globalSummary:
      'Les répondants sont globalement satisfaits. La note moyenne est de 4,2/5. Les retours mentionnent surtout la qualité du service et l\'accueil.',
    trends: [
      'Hausse des notes 4 et 5 sur les 7 derniers jours',
      'Mot « accueil » cité dans 60 % des commentaires positifs',
      '2 retours négatifs liés au temps d\'attente',
    ],
  },
  {
    formId: 2,
    formTitle: 'Sondage Evénement',
    totalResponses: 12,
    lastSubmission: 'Il y a 1 h',
    sentiment: 'Neutre',
    sentimentScore: 65,
    globalSummary:
      'Les participants trouvent l\'événement intéressant mais souhaitent plus d\'interactivité. Le taux de satisfaction reste correct avec une marge de progression.',
    trends: [
      'Demande récurrente pour plus d\'ateliers pratiques',
      'Appréciation de l\'organisation générale',
      'Suggestions sur la durée des sessions',
    ],
  },
]

export const formResponses: FormResponse[] = [
  {
    id: 1,
    formId: 1,
    submittedAt: '17 juil. 2026, 11:28',
    preview: 'Note: 5 — Excellent service, je recommande !',
    sentiment: 'Positif',
  },
  {
    id: 2,
    formId: 1,
    submittedAt: '17 juil. 2026, 10:45',
    preview: 'Note: 4 — Très bon accueil, plat un peu long à arriver.',
    sentiment: 'Positif',
  },
  {
    id: 3,
    formId: 1,
    submittedAt: '16 juil. 2026, 19:12',
    preview: 'Note: 2 — Attente trop longue en salle.',
    sentiment: 'Négatif',
  },
  {
    id: 4,
    formId: 2,
    submittedAt: '17 juil. 2026, 09:30',
    preview: 'Événement bien organisé, contenu intéressant.',
    sentiment: 'Neutre',
  },
  {
    id: 5,
    formId: 2,
    submittedAt: '16 juil. 2026, 18:00',
    preview: 'Bonne expérience, j\'aurais aimé plus d\'échanges.',
    sentiment: 'Neutre',
  },
]

export function getAnalyticsByFormId(formId: number) {
  return formAnalyticsList.find((item) => item.formId === formId)
}

export function getResponsesByFormId(formId: number) {
  return formResponses.filter((item) => item.formId === formId)
}
