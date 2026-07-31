import type { FieldType } from '../../../forms/types'

export type ElementCategoryId =
  | 'frequent'
  | 'display'
  | 'choices'
  | 'time'
  | 'rating'
  | 'text'
  | 'contact'
  | 'number'
  | 'misc'
  | 'layout'
  | 'media'
  | 'page'

export type CatalogElement = {
  id: string
  label: string
  category: ElementCategoryId
  fieldType: FieldType
  /** Stub UI only (no full input behavior yet). */
  stub?: boolean
  defaultLabel: string
  defaultOptions?: string[]
  pageFeature?: 'payment' | 'scheduling' | 'progress'
}

export const ELEMENT_CATEGORIES: Array<{ id: ElementCategoryId; label: string }> = [
  { id: 'frequent', label: 'Frequently used' },
  { id: 'display', label: 'Display text' },
  { id: 'choices', label: 'Choices' },
  { id: 'time', label: 'Time' },
  { id: 'rating', label: 'Rating & Ranking' },
  { id: 'text', label: 'Text' },
  { id: 'contact', label: 'Contact Info' },
  { id: 'number', label: 'Number' },
  { id: 'misc', label: 'Miscellaneous' },
  { id: 'layout', label: 'Navigation & Layout' },
  { id: 'media', label: 'Media' },
  { id: 'page', label: 'Page features' },
]

export const ELEMENT_CATALOG: CatalogElement[] = [
  // Frequent
  { id: 'short_answer', label: 'Short answer', category: 'frequent', fieldType: 'TEXT', defaultLabel: 'Short answer' },
  { id: 'multiple_choice', label: 'Multiple choice', category: 'frequent', fieldType: 'SINGLE_CHOICE', defaultLabel: 'Multiple choice', defaultOptions: ['Option 1', 'Option 2', 'Option 3'] },
  { id: 'email', label: 'Email input', category: 'frequent', fieldType: 'EMAIL', defaultLabel: 'Email' },

  // Display
  { id: 'h1', label: 'H1', category: 'display', fieldType: 'DISPLAY_H1', stub: true, defaultLabel: 'Heading 1' },
  { id: 'heading', label: 'Heading', category: 'display', fieldType: 'DISPLAY_HEADING', stub: true, defaultLabel: 'Heading' },
  { id: 'paragraph', label: 'Paragraph', category: 'display', fieldType: 'DISPLAY_PARAGRAPH', stub: true, defaultLabel: 'Write a paragraph…' },
  { id: 'banner', label: 'Banner', category: 'display', fieldType: 'DISPLAY_BANNER', stub: true, defaultLabel: 'Banner message' },

  // Choices
  { id: 'dropdown', label: 'Dropdown', category: 'choices', fieldType: 'DROPDOWN', defaultLabel: 'Dropdown', defaultOptions: ['Option 1', 'Option 2'] },
  { id: 'picture_choice', label: 'Picture choice', category: 'choices', fieldType: 'PICTURE_CHOICE', stub: true, defaultLabel: 'Picture choice', defaultOptions: ['A', 'B'] },
  { id: 'multiselect', label: 'Multiselect', category: 'choices', fieldType: 'MULTISELECT', defaultLabel: 'Multiselect', defaultOptions: ['Option 1', 'Option 2'] },
  { id: 'switch', label: 'Switch', category: 'choices', fieldType: 'SWITCH', defaultLabel: 'Switch', defaultOptions: ['Oui', 'Non'] },
  { id: 'multiple_choice_choices', label: 'Multiple choice', category: 'choices', fieldType: 'SINGLE_CHOICE', defaultLabel: 'Multiple choice', defaultOptions: ['Option 1', 'Option 2'] },
  { id: 'checkbox', label: 'Checkbox', category: 'choices', fieldType: 'CHECKBOX', defaultLabel: 'Checkbox', defaultOptions: ['Option'] },
  { id: 'checkboxes', label: 'Checkboxes', category: 'choices', fieldType: 'MULTIPLE_CHOICE', defaultLabel: 'Checkboxes', defaultOptions: ['Option 1', 'Option 2'] },
  { id: 'choice_matrix', label: 'Choice matrix', category: 'choices', fieldType: 'CHOICE_MATRIX', stub: true, defaultLabel: 'Choice matrix', defaultOptions: ['Row 1', 'Row 2'] },

  // Time
  { id: 'date', label: 'Date picker', category: 'time', fieldType: 'DATE', defaultLabel: 'Date' },
  { id: 'datetime', label: 'Date time picker', category: 'time', fieldType: 'DATE_TIME', stub: true, defaultLabel: 'Date & time' },
  { id: 'time', label: 'Time picker', category: 'time', fieldType: 'TIME', stub: true, defaultLabel: 'Time' },
  { id: 'daterange', label: 'Date range', category: 'time', fieldType: 'DATE_RANGE', stub: true, defaultLabel: 'Date range' },

  // Rating
  { id: 'ranking', label: 'Ranking', category: 'rating', fieldType: 'RANKING', stub: true, defaultLabel: 'Ranking', defaultOptions: ['Item 1', 'Item 2', 'Item 3'] },
  { id: 'star_rating', label: 'Star Rating', category: 'rating', fieldType: 'RATING', defaultLabel: 'Star rating' },
  { id: 'slider', label: 'Slider', category: 'rating', fieldType: 'SLIDER', stub: true, defaultLabel: 'Slider' },
  { id: 'opinion', label: 'Opinion scale', category: 'rating', fieldType: 'OPINION_SCALE', stub: true, defaultLabel: 'Opinion scale' },

  // Text
  { id: 'short_text', label: 'Short answer', category: 'text', fieldType: 'TEXT', defaultLabel: 'Short answer' },
  { id: 'long_text', label: 'Long answer', category: 'text', fieldType: 'TEXTAREA', defaultLabel: 'Long answer' },
  { id: 'rich_text', label: 'Rich text', category: 'text', fieldType: 'RICH_TEXT', stub: true, defaultLabel: 'Rich text' },

  // Contact
  { id: 'email_contact', label: 'Email input', category: 'contact', fieldType: 'EMAIL', defaultLabel: 'Email' },
  { id: 'phone', label: 'Phone number', category: 'contact', fieldType: 'PHONE', defaultLabel: 'Phone' },
  { id: 'address', label: 'Address', category: 'contact', fieldType: 'ADDRESS', stub: true, defaultLabel: 'Address' },

  // Number
  { id: 'number', label: 'Number', category: 'number', fieldType: 'NUMBER', defaultLabel: 'Number' },
  { id: 'currency', label: 'Currency', category: 'number', fieldType: 'CURRENCY', stub: true, defaultLabel: 'Amount' },

  // Misc
  { id: 'url', label: 'URL input', category: 'misc', fieldType: 'URL', stub: true, defaultLabel: 'Website' },
  { id: 'color', label: 'Color picker', category: 'misc', fieldType: 'COLOR', stub: true, defaultLabel: 'Color' },
  { id: 'password', label: 'Password', category: 'misc', fieldType: 'PASSWORD', stub: true, defaultLabel: 'Password' },
  { id: 'file', label: 'File uploader', category: 'misc', fieldType: 'FILE', stub: true, defaultLabel: 'Upload a file' },
  { id: 'signature', label: 'Signature', category: 'misc', fieldType: 'SIGNATURE', stub: true, defaultLabel: 'Signature' },
  { id: 'voice', label: 'Voice recording', category: 'misc', fieldType: 'VOICE', stub: true, defaultLabel: 'Voice recording' },
  { id: 'submission_picker', label: 'Submission picker', category: 'misc', fieldType: 'SUBMISSION_PICKER', stub: true, defaultLabel: 'Submission picker' },
  { id: 'subform', label: 'Subform', category: 'misc', fieldType: 'SUBFORM', stub: true, defaultLabel: 'Subform' },
  { id: 'captcha', label: 'Captcha', category: 'misc', fieldType: 'CAPTCHA', stub: true, defaultLabel: 'Captcha' },
  { id: 'location', label: 'Location coordinates', category: 'misc', fieldType: 'LOCATION', stub: true, defaultLabel: 'Location' },
  { id: 'table', label: 'Table', category: 'misc', fieldType: 'TABLE', stub: true, defaultLabel: 'Table' },

  // Layout
  { id: 'section', label: 'Section collapse', category: 'layout', fieldType: 'SECTION_COLLAPSE', stub: true, defaultLabel: 'Section' },
  { id: 'divider', label: 'Divider', category: 'layout', fieldType: 'DISPLAY_DIVIDER', stub: true, defaultLabel: 'Divider' },
  { id: 'html', label: 'HTML', category: 'layout', fieldType: 'DISPLAY_HTML', stub: true, defaultLabel: '<p>HTML block</p>' },

  // Media
  { id: 'image', label: 'Image', category: 'media', fieldType: 'DISPLAY_IMAGE', stub: true, defaultLabel: 'Image' },
  { id: 'video', label: 'Video', category: 'media', fieldType: 'DISPLAY_VIDEO', stub: true, defaultLabel: 'Video' },
  { id: 'pdf', label: 'PDF viewer', category: 'media', fieldType: 'DISPLAY_PDF', stub: true, defaultLabel: 'PDF' },
  { id: 'social', label: 'Social media links', category: 'media', fieldType: 'DISPLAY_SOCIAL', stub: true, defaultLabel: 'Social links' },

  // Page features
  { id: 'progress', label: 'Progress bar', category: 'page', fieldType: 'PROGRESS_BAR', stub: true, defaultLabel: 'Progress', pageFeature: 'progress' },
  { id: 'payment_page', label: 'Payment page', category: 'page', fieldType: 'TEXT', stub: true, defaultLabel: 'Payment', pageFeature: 'payment' },
  { id: 'scheduling_page', label: 'Scheduling page', category: 'page', fieldType: 'TEXT', stub: true, defaultLabel: 'Scheduling', pageFeature: 'scheduling' },
]

export const CATALOG_MIME = 'application/x-agenticforms-element'
