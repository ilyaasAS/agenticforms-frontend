import type { FormTheme } from '../../dashboard/forms/formData'
import type { EndingBlock } from '../ending/endingTypes'
import type { CoverButtonResolveContext } from '../cover/coverButtonText'
import {
  evaluateVisibilityNode,
  isElementVisible,
  visibilityLogicHasRules,
  type VisibilityEvalContext,
} from '../../../forms/visibilityLogic'
import { PublicEndingBlockView } from '../../public/PublicEndingBlockView'
import type { ReviewConfig, ReviewRow } from './reviewTypes'
import { reviewButtonTextColor } from './reviewTypes'

type ReviewPageViewProps = {
  title?: string
  description?: string
  /** Blocs catalogue (Titre, etc.) — Fillout-like. */
  contentBlocks?: EndingBlock[]
  rows: ReviewRow[]
  config: ReviewConfig
  theme: FormTheme
  /** Mode éditeur : pas d’action réelle. */
  preview?: boolean
  submitting?: boolean
  onEditField?: (fieldId: number | null, sourcePageId: string | null) => void
  onSubmit?: () => void
  /** Optionnel : clic sur « Passer » (sinon = submit). */
  onSkip?: () => void
  visibilityCtx?: VisibilityEvalContext
  templateCtx?: CoverButtonResolveContext
}

export function ReviewPageView({
  title,
  description,
  contentBlocks = [],
  rows,
  config,
  theme,
  preview = false,
  submitting = false,
  onEditField,
  onSubmit,
  onSkip,
  visibilityCtx,
  templateCtx,
}: ReviewPageViewProps) {
  const showEdit = config.showEditButtons
  const hasBlocks = contentBlocks.length > 0
  const buttonBg = config.submitButtonBg?.trim() || theme.buttonBg
  const buttonFg = reviewButtonTextColor(config.submitButtonBg, theme.buttonText)
  const ctx: VisibilityEvalContext = visibilityCtx ?? { answers: {} }

  const summaryVisible = isElementVisible({
    hideAlways: config.summaryHideAlways,
    hideMode: config.summaryHideMode,
    visibilityLogic: config.summaryVisibilityLogic,
    ctx,
  })
  const buttonVisible = isElementVisible({
    hideAlways: false,
    hideMode: config.buttonHideMode,
    visibilityLogic: config.buttonVisibilityLogic,
    ctx,
  })
  const buttonDisabledByLogic =
    visibilityLogicHasRules(config.buttonDisableLogic) &&
    evaluateVisibilityNode(config.buttonDisableLogic!, ctx)

  return (
    <div className="w-full max-w-xl space-y-4 text-left" style={{ color: theme.textColor }}>
      {hasBlocks ? (
        contentBlocks.map((block) => (
          <PublicEndingBlockView
            key={block.id}
            block={block}
            theme={theme}
            visibilityCtx={visibilityCtx}
            templateCtx={templateCtx}
          />
        ))
      ) : (
        <>
          <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
            {title?.trim() || 'Veuillez vérifier votre soumission.'}
          </h1>
          {description?.trim() ? (
            <p className="mt-2 text-sm sm:text-base" style={{ color: theme.mutedColor }}>
              {description.trim()}
            </p>
          ) : null}
        </>
      )}

      {summaryVisible ? (
        <div
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: theme.inputBorder, backgroundColor: theme.inputBg }}
        >
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm" style={{ color: theme.mutedColor }}>
              Aucun champ à afficher. Cochez des champs dans les paramètres de la page.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: theme.inputBorder }}>
              {rows.map((row) => (
                <li
                  key={
                    row.kind === 'scheduling'
                      ? `scheduling-${row.sourcePageId ?? row.label}`
                      : `field-${row.fieldId ?? row.label}`
                  }
                  className="flex items-start justify-between gap-4 px-4 py-3"
                  style={{ borderColor: theme.inputBorder }}
                >
                  <span className="shrink-0 text-sm font-medium">{row.label}</span>
                  <div className="flex min-w-0 flex-1 items-start justify-end gap-3">
                    <span
                      className={`min-w-0 text-right text-sm break-words ${
                        row.unanswered ? 'italic opacity-70' : ''
                      }`}
                      style={{ color: row.unanswered ? theme.mutedColor : theme.textColor }}
                    >
                      {row.value}
                    </span>
                    {showEdit ? (
                      <button
                        type="button"
                        disabled={preview}
                        onClick={() => {
                          if (preview) return
                          onEditField?.(row.fieldId, row.sourcePageId)
                        }}
                        className="shrink-0 text-sm font-medium disabled:opacity-50"
                        style={{ color: theme.buttonBg }}
                      >
                        Modifier
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {buttonVisible ? (
        <div
          className={
            config.submitButtonAlign === 'stretch'
              ? 'flex w-full flex-col items-stretch gap-2'
              : `flex flex-col gap-2 ${
                  config.submitButtonAlign === 'left'
                    ? 'items-start'
                    : config.submitButtonAlign === 'center'
                      ? 'items-center'
                      : 'items-end'
                }`
          }
        >
          <button
            type="button"
            disabled={preview || submitting || buttonDisabledByLogic}
            onClick={() => {
              if (preview || buttonDisabledByLogic) return
              onSubmit?.()
            }}
            className={`rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60 ${
              config.submitButtonAlign === 'stretch' ? 'w-full' : ''
            }`}
            style={{ backgroundColor: buttonBg, color: buttonFg }}
          >
            {submitting ? 'Envoi…' : config.submitButtonText || 'Soumettre'}
          </button>
          {config.showSkipButton ? (
            <button
              type="button"
              disabled={preview || submitting}
              onClick={() => {
                if (preview) return
                if (onSkip) onSkip()
                else onSubmit?.()
              }}
              className="text-sm font-medium underline disabled:opacity-50"
              style={{ color: theme.mutedColor }}
            >
              {config.skipButtonText || 'Passer'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
