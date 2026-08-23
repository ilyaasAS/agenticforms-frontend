export type FormStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type FieldType =
  | 'TEXT'
  | 'EMAIL'
  | 'NUMBER'
  | 'TEXTAREA'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'CHECKBOX'
  | 'RATING'
  | 'DATE'
  | 'PHONE'
  | 'DROPDOWN'
  | 'MULTISELECT'
  | 'SWITCH'
  | 'DATE_TIME'
  | 'TIME'
  | 'DATE_RANGE'
  | 'RANKING'
  | 'SLIDER'
  | 'OPINION_SCALE'
  | 'RICH_TEXT'
  | 'CURRENCY'
  | 'URL'
  | 'COLOR'
  | 'PASSWORD'
  | 'FILE'
  | 'SIGNATURE'
  | 'VOICE'
  | 'CAPTCHA'
  | 'LOCATION'
  | 'TABLE'
  | 'ADDRESS'
  | 'PICTURE_CHOICE'
  | 'CHOICE_MATRIX'
  | 'DISPLAY_H1'
  | 'DISPLAY_HEADING'
  | 'DISPLAY_PARAGRAPH'
  | 'DISPLAY_BANNER'
  | 'DISPLAY_IMAGE'
  | 'DISPLAY_VIDEO'
  | 'DISPLAY_PDF'
  | 'DISPLAY_HTML'
  | 'DISPLAY_DIVIDER'
  | 'DISPLAY_SOCIAL'
  | 'SECTION_COLLAPSE'
  | 'PROGRESS_BAR'
  | 'SUBMISSION_PICKER'
  | 'SUBFORM'

export type FormSummary = {
  id: number
  workspaceId: number
  title: string
  description: string | null
  status: FormStatus
  fieldCount: number
  createdById: number | null
  createdAt: string
  updatedAt: string
  scheduling?: boolean
}

export type AddressSubfield = 'address' | 'address2' | 'city' | 'state' | 'zip' | 'country'

export type FieldSettings = {
  caption?: string
  defaultValue?: string
  halfWidth?: boolean
  hideAlways?: boolean
  /** show_when | hide_when */
  hideMode?: 'show_when' | 'hide_when' | null
  /** Règles d’affichage / masquage (logique des paramètres d’élément). */
  visibilityLogic?: import('./visibilityLogic').VisibilityGroup | null
  minLength?: number | string | null
  maxLength?: number | string | null
  /** Réponse longue — nombre de rangées visibles. */
  rows?: number | null
  validationPattern?: 'none' | 'regex' | 'condition' | 'email' | 'phone' | string
  validationRegex?: string
  /** Validation par condition (Fillout « Ce champ est valide lorsque »). */
  validationLogic?: import('./visibilityLogic').VisibilityGroup | null
  errorMessage?: string
  /** Adresse — pays fixe + code pays / nom. */
  fixedCountry?: boolean
  country?: string
  /** Sous-champs obligatoires quand « Obligatoire » est actif. */
  requiredSubfields?: AddressSubfield[]
  showAddressLine2?: boolean
  defaultAddress?: string
  defaultAddress2?: string
  defaultCity?: string
  defaultZip?: string
  defaultState?: string
  /** Captcha — invisible | checkbox (case à cocher). */
  captchaVersion?: 'invisible' | 'checkbox' | null
  /** Localisation / vocal — texte du bouton. */
  buttonLabel?: string | null
  /** Enregistrement vocal — transcription via Web Speech API du navigateur. */
  enableTranscription?: boolean | null
  /** Choix multiple — style d’affichage des options. */
  choiceStyle?: 'bubble' | 'standard' | null
  /** Choix multiple — option « Autre » avec saisie libre. */
  allowOther?: boolean | null
  /** Choix multiple — mélanger l’ordre des options côté répondant. */
  randomizeOrder?: boolean | null
  /**
   * Classement / choix — options alimentées dynamiquement depuis une autre réponse
   * (ou paramètre URL), au lieu d’une liste fixe seule.
   */
  dynamicOptions?: boolean | null
  /** Référence source, ex. `{{field:12}}` ou `{{url.utm_campaign}}`. */
  dynamicOptionsSource?: string | null
  /** Choix multiple — valeurs internes distinctes des libellés. */
  customValues?: boolean | null
  /** Valeurs personnalisées alignées sur `options` (même index). */
  optionValues?: string[] | null
  /** Disposition des options : enveloppé / une colonne / deux colonnes. */
  optionsLayout?: 'wrap' | 'single' | 'two' | null
  /** Choix d'image — sélection multiple. */
  allowMultiple?: boolean | null
  /** Choix d'image — URLs d’images alignées sur `options`. */
  optionImages?: Array<string | null> | null
  /** Choix d'image — hauteur de l’aperçu (px). */
  imageHeight?: number | null
  /** Choix d'image — une image par ligne sur mobile. */
  onePerLineMobile?: boolean | null
  /** Choix d'image — mise en page. */
  pictureLayout?: 'normal' | 'compact' | null
  /** Choix d'image — couleur de fond des cartes. */
  optionBgColor?: string | null
  /** Sélection multiple — nombre min / max de choix. */
  minSelections?: number | null
  maxSelections?: number | null
  /** Sélection multiple — conserver l’ordre des valeurs sélectionnées. */
  preserveValueOrder?: boolean | null
  /** Matrice de choix — libellés des colonnes. */
  matrixColumns?: string[] | null
  /** Date — format d’affichage. */
  dateFormat?:
    | 'MM/DD/YYYY'
    | 'DD/MM/YYYY'
    | 'YYYY-MM-DD'
    | 'YYYY/MM/DD'
    | 'DD.MM.YYYY'
    | 'MMM D, YYYY'
    | 'MMMM D, YYYY'
    | 'custom'
    | null
  /** Date — format personnalisé (si dateFormat = custom). */
  customDateFormat?: string | null
  /** Date — bascule « Coutume » Fillout. */
  dateFormatCustom?: boolean | null
  /** Date — premier jour de la semaine. */
  firstDayOfWeek?:
    | 'sunday'
    | 'monday'
    | 'tuesday'
    | 'wednesday'
    | 'thursday'
    | 'friday'
    | 'saturday'
    | null
  /** Date — bornes ISO AAAA-MM-JJ. */
  minDate?: string | null
  maxDate?: string | null
  /** Date+heure — format d’heure. */
  timeFormat?: 'h:mm A' | 'HH:mm' | 'custom' | null
  timeFormatCustom?: boolean | null
  customTimeFormat?: string | null
  /** Date+heure — pas en minutes. */
  timeStepMinutes?: number | null
  /** Date+heure — bornes d’heure (ex. 15:00 ou 3pm). */
  minTime?: string | null
  maxTime?: string | null
  /** Période couverte — espaces réservés début / fin. */
  startPlaceholder?: string | null
  endPlaceholder?: string | null
  /** Période couverte — dates par défaut ISO AAAA-MM-JJ. */
  defaultStartDate?: string | null
  defaultEndDate?: string | null
  /** Devise — code ISO (ex. USD). */
  currencyCode?: string | null
  /** Devise — activer la conversion affichée. */
  convertCurrency?: boolean | null
  /** Devise — code cible de conversion. */
  convertToCurrency?: string | null
  /** Devise — appliquer le format régional. */
  currencyFormatEnabled?: boolean | null
  /** Devise — format d’affichage. */
  currencyFormat?: 'us' | 'europe' | 'canada' | null
  /** Téléphone — pays ISO par défaut (ex. US, FR). */
  phoneCountry?: string | null
  /** Téléphone — verrouiller le pays par défaut. */
  phoneDefaultCountryEnabled?: boolean | null
  /** Téléphone — masquer le sélecteur de pays. */
  hideCountrySelection?: boolean | null
  /** Effondrement de section — couleur de fond du titre. */
  sectionColor?: string | null
  /** Effondrement de section — section pliable côté répondant. */
  isCollapsible?: boolean | null
  /** Fichier — nombre min / max de fichiers. */
  minFiles?: number | string | null
  maxFiles?: number | string | null
  /** Fichier — taille max (Mo) quand la limite est active. */
  maxFileSizeMb?: number | null
  /** Fichier — activer la limite de taille. */
  limitFileSize?: boolean | null
  /** Fichier — afficher les limites sous la zone. */
  showUploadLimits?: boolean | null
  /** Fichier — ids de types acceptés (jpeg, png, pdf…). */
  acceptedFileTypes?: string[] | null
  /** Signature — en-tête du modal. */
  signatureHeader?: string | null
  /** Signature — afficher l’option téléchargement. */
  showSignatureUpload?: boolean | null
  /** Signature — afficher l’option taper. */
  showSignatureType?: boolean | null
  /** Évaluation par étoiles — nombre d’étoiles (1–10). */
  starCount?: number | null
  /** Évaluation par étoiles — couleur de remplissage. */
  starColor?: string | null
  /** Évaluation par étoiles — autoriser les demi-étoiles. */
  allowHalfStars?: boolean | null
  /** Évaluation par étoiles — modifiable par le répondant. */
  ratingEditable?: boolean | null
  /** Curseur — minimum. */
  sliderMin?: number | null
  /** Curseur — maximum. */
  sliderMax?: number | null
  /** Curseur — taille du pas. */
  sliderStep?: number | null
  /** Curseur — afficher la valeur actuelle. */
  showCurrentValue?: boolean | null
  /** Curseur — afficher en pourcentage. */
  showAsPercentage?: boolean | null
  /** Curseur — étiquette gauche. */
  sliderLeftLabel?: string | null
  /** Curseur — étiquette droite. */
  sliderRightLabel?: string | null
  /** Échelle d'opinion — début. */
  scaleStart?: number | null
  /** Échelle d'opinion — fin. */
  scaleEnd?: number | null
  /** Échelle d'opinion — étiquette gauche. */
  scaleLeftLabel?: string | null
  /** Échelle d'opinion — étiquette droite. */
  scaleRightLabel?: string | null
  /** Sélecteur de soumissions — formulaires sources. */
  linkedFormIds?: number[] | null
  /** Sélecteur de soumissions — champ principal (libellé). */
  primaryFieldId?: number | null
  /** Sélecteur de soumissions — champs secondaires à afficher. */
  displayFieldIds?: number[] | null
  /** Sélecteur de soumissions — texte bouton Ajouter. */
  pickerAddButtonText?: string | null
  /** Sélecteur de soumissions — texte bouton Modifier. */
  pickerChangeButtonText?: string | null
  /** Sélecteur de soumissions — placeholder recherche. */
  pickerSearchPlaceholder?: string | null
  /** Sélecteur de soumissions — couleur de fond du bouton. */
  pickerButtonBg?: string | null
  /** Sélecteur de soumissions — autoriser la création d’entrées (UI). */
  allowCreateEntries?: boolean | null
  /** Sélecteur de soumissions — minimum d’enregistrements. */
  pickerMinEnabled?: boolean | null
  pickerMinCount?: number | null
  /** Sélecteur de soumissions — maximum d’enregistrements. */
  pickerMaxEnabled?: boolean | null
  pickerMaxCount?: number | null
  /** Sélecteur de soumissions — tri. */
  pickerSortFieldId?: number | null
  pickerSortDirection?: 'asc' | 'desc' | null
  /** Sous-formulaire — formulaire lié. */
  subformFormId?: number | null
  /** Sous-formulaire — texte du bouton Créer. */
  subformButtonText?: string | null
  /** Sous-formulaire — libellé d’une soumission. */
  subformSubmissionText?: string | null
  /** Page de planification — champ créneau (Calendly). */
  schedulingSlot?: boolean | null
  /** Tableau — colonnes. */
  tableColumns?: Array<{
    id: string
    label: string
    columnType: string
    options?: string[] | null
    width?: number | null
  }> | null
}

export type FormField = {
  id: number
  formId: number
  label: string
  fieldType: FieldType
  required: boolean
  displayOrder: number
  options: string[]
  placeholder: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
  createdAt: string
  updatedAt: string
}

export type CoverImagePositionApi = {
  x: number
  y: number
  /** Zoom (1–2). Optionnel pour rétrocompatibilité. */
  scale?: number
}

export type FormPageApi = {
  id: string
  type: string
  title: string
  navLabel?: string | null
  description?: string | null
  fieldIds: number[]
  buttonText?: string | null
  headerImage?: string | null
  coverLayoutMedia?: string | null
  coverImagePosition?: CoverImagePositionApi | null
  /** @deprecated legacy API — lu en fallback vers headerImage */
  imageAboveTitle?: string | null
  /** @deprecated legacy API — lu en fallback vers coverLayoutMedia */
  coverMediaUrl?: string | null
  customCoverLayout?: string | null
  endingConfig?: {
    type?: string | null
    confetti?: boolean | null
    redirectUrl?: string | null
    targetFormId?: string | null
    hideIcon?: boolean | null
    hideBranding?: boolean | null
    hideMainBlock?: boolean | null
    showSchedulingDetails?: boolean | null
    showPaymentDetails?: boolean | null
    blocks?: Array<{
      id: string
      type: string
      label?: string | null
      text?: string | null
      description?: string | null
      url?: string | null
      alignment?: string | null
      level?: string | null
      src?: string | null
      alt?: string | null
      html?: string | null
      css?: string | null
      allowScripts?: boolean | null
      renderInIframe?: boolean | null
      buttonText?: string | null
      buttonColor?: string | null
      openInNewTab?: boolean | null
      restartFromPage?: boolean | null
      restartPageId?: string | null
      borderStyle?: string | null
      alertType?: string | null
      halfWidth?: boolean | null
      maxHeight?: number | null
      hideAlways?: boolean | null
      hideConditionMode?: string | null
      visibilityLogic?: unknown
    }> | null
  } | null
  reviewConfig?: {
    showEditButtons?: boolean | null
    showHiddenFields?: boolean | null
    visibleFieldIds?: number[] | null
    submitButtonText?: string | null
    submitButtonAlign?: string | null
    submitButtonBg?: string | null
    showSkipButton?: boolean | null
    skipButtonText?: string | null
    summaryHideAlways?: boolean | null
    summaryHideMode?: string | null
    summaryVisibilityLogic?: unknown
    buttonDisableLogic?: unknown
    buttonHideMode?: string | null
    buttonVisibilityLogic?: unknown
  } | null
  loginConfig?: {
    verificationType?: string | null
    methods?: string[] | null
    allowEditResponses?: boolean | null
    buttonText?: string | null
    restrictDomains?: boolean | null
    allowedDomains?: string[] | null
    singleSubmissionLimit?: boolean | null
    limitTitle?: string | null
    limitSubtitle?: string | null
    emailSubject?: string | null
    title?: string | null
    description?: string | null
    passwordConfigured?: boolean | null
  } | null
  paymentConfig?: {
    paymentType?: string | null
    productName?: string | null
    productDescription?: string | null
    amount?: number | null
    currency?: string | null
    billingInterval?: string | null
    imageUrl?: string | null
    checkoutTitle?: string | null
    allowDiscountCodes?: boolean | null
    collectEmails?: boolean | null
    includeFreeTrial?: boolean | null
    freeTrialDays?: string | number | null
    suggestPresetAmount?: boolean | null
    presetAmount?: number | null
    defineLimits?: boolean | null
    minAmount?: number | null
    maxAmount?: number | null
    prefillFields?: boolean | null
    prefillEmailRef?: string | null
    prefillNameRef?: string | null
    prefillPhoneRef?: string | null
    prefillDiscountRef?: string | null
    paymentMethods?: string[] | null
    stripePaymentDescription?: string | null
    buttonText?: string | null
    showTestimonial?: boolean | null
    testimonial?: {
      name?: string | null
      handle?: string | null
      text?: string | null
      imageUrl?: string | null
    } | null
    showWarning?: boolean | null
    warningText?: string | null
    sendReceipt?: boolean | null
  } | null
  progressStepId?: string | null
  contentBlocks?: Array<{
    id: string
    type: string
    label?: string | null
    text?: string | null
    description?: string | null
    url?: string | null
    alignment?: string | null
    level?: string | null
    src?: string | null
    alt?: string | null
    html?: string | null
    css?: string | null
    allowScripts?: boolean | null
    renderInIframe?: boolean | null
    buttonText?: string | null
    buttonColor?: string | null
    openInNewTab?: boolean | null
    restartFromPage?: boolean | null
    restartPageId?: string | null
    borderStyle?: string | null
    alertType?: string | null
    halfWidth?: boolean | null
    maxHeight?: number | null
    hideAlways?: boolean | null
    hideConditionMode?: string | null
    visibilityLogic?: unknown
    socialLinks?: Array<{ id?: string | null; platform?: string | null; url?: string | null }> | null
    iconStyle?: string | null
  }> | null
  canvasOrder?: string[] | null
}

export type ProgressBarConfigApi = {
  enabled?: boolean | null
  color?: string | null
  steps?: Array<{ id?: string | null; label?: string | null }> | null
}

export type FormDetail = {
  id: number
  workspaceId: number
  title: string
  description: string | null
  status: FormStatus
  createdById: number | null
  fields: FormField[]
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
  themeId?: string | null
  progressBar?: ProgressBarConfigApi | null
  createdAt: string
  updatedAt: string
  publishedAt?: string | null
  hasUnpublishedChanges?: boolean
}

export type LogicConditionApi = {
  fieldId: string
  operator: string
  value: string | null
}

export type LogicRuleApi = {
  id: string
  sourcePageId: string
  targetPageId: string
  conditions: LogicConditionApi[]
  logic?: unknown
  isDefault?: boolean | null
}

export type CalculationRuleApi = {
  id: string
  label?: string | null
  conditions: LogicConditionApi[]
  logic?: unknown
  operation?: string | null
  always?: boolean | null
  resultValue?: string | null
}

export type CalculationApi = {
  id: string
  name: string
  type: string
  initialValue?: string | null
  rules: CalculationRuleApi[]
  startFieldId?: string | null
  startRefKind?: string | null
  endFieldId?: string | null
  endRefKind?: string | null
  units?: string | null
}

export type CreateFormPayload = {
  title: string
  description?: string | null
  status?: FormStatus
  fields?: CreateFormFieldPayload[]
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
  themeId?: string | null
}

export type UpdateFormPayload = {
  title?: string
  description?: string | null
  status?: FormStatus
  logicRules?: LogicRuleApi[]
  calculations?: CalculationApi[]
  pages?: FormPageApi[]
  themeId?: string | null
  progressBar?: ProgressBarConfigApi | null
}

export type CreateFormFieldPayload = {
  label: string
  fieldType: FieldType
  required?: boolean
  displayOrder?: number
  options?: string[]
  placeholder?: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
}

export type UpdateFormFieldPayload = {
  label?: string
  fieldType?: FieldType
  required?: boolean
  displayOrder?: number
  options?: string[]
  placeholder?: string | null
  uiComponent?: string | null
  settings?: FieldSettings | null
}

export type ReorderFormFieldsPayload = {
  fieldIds: number[]
}

export type FormResultsField = {
  id: number
  label: string
  fieldType?: FieldType | string
  displayOrder: number
  options?: string[]
  /** Champ retiré du formulaire mais conservé pour l’historique des réponses. */
  removed?: boolean
  settings?: FieldSettings | null
}

export type FormSubmissionRow = {
  id: number
  submittedAt: string
  /** E-mail vérifié via la page Connexion. */
  respondentEmail?: string | null
  /** Jackson sérialise les clés Long en string. */
  answers: Record<string, string | null>
}

export type FormResults = {
  formId: number
  title: string
  submissionCount: number
  viewCount: number
  completionRate: number | null
  fields: FormResultsField[]
  submissions: FormSubmissionRow[]
}

export type InProgressSession = {
  sessionId: string
  formId: number
  lastFieldId: number | null
  lastFieldLabel: string | null
  currentStep: number
  totalSteps: number
  progressPercent: number
  answers: Record<string, string | null>
  respondentEmail?: string | null
  updatedAt: string
  createdAt: string
}

export function formStatusLabel(status: FormStatus): 'Actif' | 'Brouillon' | 'Archivé' {
  switch (status) {
    case 'PUBLISHED':
      return 'Actif'
    case 'ARCHIVED':
      return 'Archivé'
    case 'DRAFT':
    default:
      return 'Brouillon'
  }
}

/** Relatif FR à partir d'un ISO datetime (ex: "5 min", "2 h", "1 j"). */
export function parseApiDate(isoDate: string): Date {
  const trimmed = isoDate.trim()
  if (!trimmed) {
    return new Date(Number.NaN)
  }
  // Sans offset → traiter comme UTC (évite le biais LocalDateTime / Docker UTC vs navigateur local).
  const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)
  if (!hasZone && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    return new Date(`${trimmed}Z`)
  }
  return new Date(trimmed)
}

export function formatModifiedAgo(isoDate: string): string {
  const date = parseApiDate(isoDate)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  const diffMs = Math.max(0, Date.now() - date.getTime())
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) {
    return 'à l’instant'
  }
  if (minutes < 60) {
    return `${minutes} min`
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours} h`
  }

  const days = Math.floor(hours / 24)
  if (days < 30) {
    return `${days} j`
  }

  const months = Math.floor(days / 30)
  if (months < 12) {
    return `${months} mois`
  }

  const years = Math.floor(days / 365)
  return `${years} an${years > 1 ? 's' : ''}`
}
