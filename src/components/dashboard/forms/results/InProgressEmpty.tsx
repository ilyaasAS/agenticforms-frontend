import { Link } from 'react-router-dom'

type InProgressEmptyProps = {
  formId: number
}

export function InProgressEmpty({ formId }: InProgressEmptyProps) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <div className="max-w-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-lg text-amber-600">
          ◌
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Aucune réponse en cours</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Les soumissions partielles et abandonnées apparaîtront ici dès que le suivi des
          sessions répondants sera activé. Pour l’instant, seules les réponses complètes sont
          enregistrées.
        </p>
        <Link
          to={`/dashboard/forms/${formId}/share`}
          className="mt-5 inline-flex rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Voir le lien public
        </Link>
      </div>
    </div>
  )
}
