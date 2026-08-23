import type { FieldSettings, FieldType, UpdateFormFieldPayload } from '../../../forms/types'
import type { FormQuestion } from '../../dashboard/forms/formData'
import { syncOptionValues } from '../fields/multipleChoiceField'
import { syncOptionImages } from '../fields/pictureChoiceField'
import type { CatalogElement } from './elementCatalog'
import { ELEMENT_CATALOG } from './elementCatalog'

const OPTION_LIST_FIELD_TYPES = new Set<FieldType>([
  'SINGLE_CHOICE',
  'DROPDOWN',
  'PICTURE_CHOICE',
  'MULTISELECT',
  'MULTIPLE_CHOICE',
  'SWITCH',
  'RANKING',
  'CHOICE_MATRIX',
])

function usesOptionList(type: FieldType | undefined): boolean {
  return type != null && OPTION_LIST_FIELD_TYPES.has(type)
}

function resolvePreservedOptions(
  existing: FormQuestion,
  element: CatalogElement,
): string[] {
  const existingOptions = (existing.options ?? []).map((item) => item.trim()).filter(Boolean)
  if (usesOptionList(existing.fieldType) && usesOptionList(element.fieldType)) {
    if (existingOptions.length > 0) return existingOptions
  }
  if (element.defaultOptions?.length) return element.defaultOptions
  return existingOptions.length > 0 ? existingOptions : []
}

function mergeChoiceSettings(
  baseSettings: FieldSettings,
  existing: FormQuestion,
  element: CatalogElement,
  preservedOptions: string[],
): FieldSettings {
  const previousSettings = existing.settings ?? {}
  const previousOptions = existing.options ?? []
  const merged: FieldSettings = { ...baseSettings }

  if (previousSettings.allowOther !== undefined && 'allowOther' in baseSettings) {
    merged.allowOther = previousSettings.allowOther
  }
  if (previousSettings.randomizeOrder !== undefined && 'randomizeOrder' in baseSettings) {
    merged.randomizeOrder = previousSettings.randomizeOrder
  }
  if (previousSettings.customValues !== undefined && 'customValues' in baseSettings) {
    merged.customValues = previousSettings.customValues
  }
  if (previousSettings.optionsLayout !== undefined && 'optionsLayout' in baseSettings) {
    merged.optionsLayout = previousSettings.optionsLayout
  }
  if (previousSettings.choiceStyle !== undefined && 'choiceStyle' in baseSettings) {
    merged.choiceStyle = previousSettings.choiceStyle
  }

  if (preservedOptions.length === 0) return merged

  if ('optionValues' in baseSettings || usesOptionList(element.fieldType)) {
    merged.optionValues = syncOptionValues(
      preservedOptions,
      previousOptions,
      previousSettings.optionValues,
    )
  }

  if (element.fieldType === 'PICTURE_CHOICE') {
    merged.optionImages = syncOptionImages(
      preservedOptions,
      previousOptions,
      previousSettings.optionImages,
    )
  }

  if (element.fieldType === 'SWITCH' && preservedOptions.length >= 2) {
    merged.optionValues = syncOptionValues(
      preservedOptions.slice(0, 2),
      previousOptions,
      previousSettings.optionValues,
    )
  }

  return merged
}

export function buildCatalogPlaceholder(element: CatalogElement): string | null {
  if (element.fieldType === 'EMAIL') return 'email@exemple.fr'
  if (element.fieldType === 'URL') return 'https://'
  if (element.fieldType === 'DATE') return 'MM/JJ/AAAA'
  if (element.stub) return `Stub · ${element.label}`
  return null
}

export function buildCatalogSettings(element: CatalogElement): FieldSettings | null {
  switch (element.fieldType) {
    case 'CAPTCHA':
      return { captchaVersion: 'checkbox', halfWidth: false }
    case 'LOCATION':
      return {
        buttonLabel: "Autoriser l'accès à la localisation",
        halfWidth: false,
      }
    case 'VOICE':
      return {
        buttonLabel: 'Enregistrer',
        halfWidth: false,
        enableTranscription: false,
      }
    case 'SINGLE_CHOICE':
      return {
        choiceStyle: 'bubble',
        allowOther: false,
        optionsLayout: 'single',
        halfWidth: false,
        customValues: false,
        randomizeOrder: false,
        optionValues: element.defaultOptions ?? ['Option 1', 'Option 2'],
      }
    case 'DROPDOWN':
      return {
        allowOther: false,
        halfWidth: false,
        customValues: false,
        randomizeOrder: false,
        optionValues: element.defaultOptions ?? ['Option 1', 'Option 2'],
      }
    case 'MULTISELECT':
      return {
        halfWidth: false,
        customValues: false,
        randomizeOrder: false,
        preserveValueOrder: false,
        minSelections: 1,
        maxSelections: null,
        optionValues: element.defaultOptions ?? ['Option 1', 'Option 2'],
      }
    case 'MULTIPLE_CHOICE':
      return {
        allowOther: false,
        optionsLayout: 'single',
        halfWidth: false,
        customValues: false,
        randomizeOrder: false,
        minSelections: 1,
        maxSelections: 5,
        optionValues: element.defaultOptions ?? ['Option 1', 'Option 2'],
      }
    case 'SWITCH':
      return { halfWidth: false, defaultValue: '' }
    case 'CHECKBOX':
      return { halfWidth: false, defaultValue: '' }
    case 'PICTURE_CHOICE':
      return {
        allowMultiple: false,
        halfWidth: false,
        customValues: false,
        randomizeOrder: false,
        onePerLineMobile: false,
        imageHeight: 130,
        pictureLayout: 'normal',
        optionBgColor: '#ffffff',
        optionImages: [null, null],
        optionValues: element.defaultOptions ?? ['Option 1', 'Option 2'],
      }
    case 'CHOICE_MATRIX':
      return {
        allowMultiple: false,
        matrixColumns: ['Col 1', 'Col 2', 'Col 3'],
      }
    case 'DATE':
      return {
        halfWidth: false,
        dateFormat: 'MM/DD/YYYY',
        dateFormatCustom: false,
        firstDayOfWeek: 'sunday',
        minDate: '',
        maxDate: '',
      }
    case 'DATE_TIME':
      return {
        dateFormat: 'MM/DD/YYYY',
        dateFormatCustom: false,
        firstDayOfWeek: 'sunday',
        timeFormat: 'h:mm A',
        timeFormatCustom: false,
        timeStepMinutes: 15,
        minDate: '',
        maxDate: '',
        minTime: '',
        maxTime: '',
      }
    case 'TIME':
      return {
        halfWidth: false,
        timeFormat: 'h:mm A',
        timeFormatCustom: false,
        timeStepMinutes: 15,
        minTime: '',
        maxTime: '',
      }
    case 'DATE_RANGE':
      return {
        halfWidth: false,
        dateFormat: 'MM/DD/YYYY',
        dateFormatCustom: false,
        firstDayOfWeek: 'sunday',
        startPlaceholder: 'Date de début',
        endPlaceholder: 'Date de fin',
        defaultStartDate: '',
        defaultEndDate: '',
        minDate: '',
        maxDate: '',
      }
    case 'EMAIL':
      return {
        halfWidth: false,
        errorMessage: 'Veuillez saisir une adresse e-mail valide.',
      }
    case 'URL':
      return {
        halfWidth: false,
        defaultValue: '',
        errorMessage: 'Veuillez saisir une URL valide.',
      }
    case 'COLOR':
      return {
        halfWidth: false,
        defaultValue: '',
        errorMessage: 'Veuillez choisir une couleur valide.',
      }
    case 'PASSWORD':
      return {
        halfWidth: false,
        defaultValue: '',
        errorMessage: 'Veuillez saisir un mot de passe valide.',
      }
    case 'FILE':
      return {
        halfWidth: false,
        defaultValue: '',
        maxFiles: 5,
        maxFileSizeMb: 20,
        limitFileSize: false,
        showUploadLimits: false,
        acceptedFileTypes: [],
        errorMessage: 'Veuillez téléverser un fichier valide.',
      }
    case 'SIGNATURE':
      return {
        halfWidth: false,
        signatureHeader: 'Veuillez apposer votre signature ci-dessous.',
        showSignatureUpload: true,
        showSignatureType: true,
        errorMessage: 'Veuillez fournir une signature.',
      }
    case 'RANKING':
      return {
        halfWidth: false,
        randomizeOrder: false,
        errorMessage: 'Veuillez classer les options.',
      }
    case 'RATING':
      return {
        halfWidth: false,
        starCount: 5,
        starColor: '#f5e6c8',
        allowHalfStars: false,
        ratingEditable: true,
        defaultValue: '',
        errorMessage: 'Veuillez choisir une note.',
      }
    case 'SLIDER':
      return {
        halfWidth: false,
        sliderMin: 0,
        sliderMax: 100,
        sliderStep: 1,
        showCurrentValue: true,
        showAsPercentage: false,
        defaultValue: '',
        sliderLeftLabel: '',
        sliderRightLabel: '',
        errorMessage: 'Veuillez choisir une valeur.',
      }
    case 'OPINION_SCALE':
      return {
        halfWidth: false,
        scaleStart: 1,
        scaleEnd: 10,
        scaleLeftLabel: '',
        scaleRightLabel: '',
        defaultValue: '',
        errorMessage: 'Veuillez choisir une note.',
      }
    case 'SUBMISSION_PICKER':
      return {
        halfWidth: false,
        linkedFormIds: [],
        primaryFieldId: null,
        displayFieldIds: [],
        allowMultiple: false,
        pickerAddButtonText: 'Ajouter',
        pickerChangeButtonText: 'Modifier',
        pickerSearchPlaceholder: 'Rechercher une option...',
        pickerButtonBg: '#ffffff',
        allowCreateEntries: false,
        pickerMinEnabled: false,
        pickerMaxEnabled: false,
        errorMessage: 'Veuillez sélectionner une soumission.',
      }
    case 'SUBFORM':
      return {
        halfWidth: false,
        subformFormId: null,
        linkedFormIds: [],
        primaryFieldId: null,
        subformButtonText: 'Créer',
        subformSubmissionText: 'Soumission',
        pickerMinEnabled: false,
        pickerMaxEnabled: false,
        errorMessage: 'Veuillez créer au moins une soumission.',
      }
    case 'TABLE':
      return {
        halfWidth: false,
        tableColumns: [],
        errorMessage: 'Veuillez remplir le tableau.',
      }
    case 'PHONE':
      return {
        halfWidth: false,
        phoneCountry: 'US',
        phoneDefaultCountryEnabled: false,
        hideCountrySelection: false,
        defaultValue: '',
        errorMessage: 'Veuillez saisir un numéro de téléphone valide.',
      }
    case 'SECTION_COLLAPSE':
      return {
        sectionColor: '#f3efe6',
        isCollapsible: false,
      }
    case 'TEXTAREA':
      return {
        halfWidth: false,
        rows: 4,
        defaultValue: '',
      }
    case 'RICH_TEXT':
      return { defaultValue: '' }
    case 'NUMBER':
      return { halfWidth: false, defaultValue: '' }
    case 'CURRENCY':
      return {
        halfWidth: false,
        defaultValue: '',
        currencyCode: 'USD',
        convertCurrency: false,
        convertToCurrency: 'EUR',
        currencyFormatEnabled: true,
        currencyFormat: 'us',
      }
    default:
      return null
  }
}

export function buildCatalogFieldChangePayload(
  element: CatalogElement,
  existing: FormQuestion,
): UpdateFormFieldPayload {
  const catalogDefaultLabels = new Set(
    ELEMENT_CATALOG.map((item) => item.defaultLabel.trim()).filter(Boolean),
  )
  const currentLabel = existing.texte_question?.trim() ?? ''
  const preservedCaption = existing.settings?.caption?.trim()
  const preservedHalfWidth = existing.settings?.halfWidth === true
  const preservedOptions = resolvePreservedOptions(existing, element)
  const baseSettings = buildCatalogSettings(element) ?? {}
  const settings: FieldSettings = usesOptionList(element.fieldType)
    ? mergeChoiceSettings(baseSettings, existing, element, preservedOptions)
    : { ...baseSettings }

  // Titre : si c’est encore un libellé catalogue (ex. « Numéro de téléphone »),
  // le remplacer par le défaut du nouveau type. Sinon garder le texte custom.
  const shouldReplaceLabel =
    !currentLabel || catalogDefaultLabels.has(currentLabel)
  const nextLabel = shouldReplaceLabel ? element.defaultLabel : currentLabel

  // Légende : ne jamais recopier le libellé (sinon double titre sur le canvas).
  // On conserve uniquement une légende custom (pas un libellé catalogue).
  if (
    preservedCaption &&
    !catalogDefaultLabels.has(preservedCaption) &&
    preservedCaption !== nextLabel
  ) {
    settings.caption = preservedCaption
  } else {
    settings.caption = undefined
  }

  if (preservedHalfWidth) settings.halfWidth = true
  if (existing.settings?.hideAlways) settings.hideAlways = true
  if (existing.settings?.hideMode) settings.hideMode = existing.settings.hideMode
  if (existing.settings?.visibilityLogic) {
    settings.visibilityLogic = existing.settings.visibilityLogic
  }

  return {
    label: nextLabel,
    fieldType: element.fieldType,
    uiComponent: element.id,
    // '' force le backend à effacer l’ancien placeholder (null est ignoré).
    placeholder: buildCatalogPlaceholder(element) ?? '',
    options: preservedOptions,
    settings,
  }
}
