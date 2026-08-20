import { Equal, Mail, Calendar, SquareChevronDown, Calculator } from 'lucide-react'
import type { TableColumnType } from './tableField'

export function tableColumnTypeIcon(type: TableColumnType) {
  switch (type) {
    case 'EMAIL':
      return Mail
    case 'DATE':
      return Calendar
    case 'DROPDOWN':
      return SquareChevronDown
    case 'NUMBER':
      return Calculator
    case 'TEXT':
    default:
      return Equal
  }
}

export function tableColumnTypeTone(type: TableColumnType): string {
  switch (type) {
    case 'EMAIL':
      return 'bg-[#cffafe] text-[#0891b2]'
    case 'DATE':
      return 'bg-[#f3e8ff] text-[#9333ea]'
    case 'DROPDOWN':
      return 'bg-[#fef3c7] text-[#d97706]'
    case 'NUMBER':
      return 'bg-[#e0e7ff] text-[#4f46e5]'
    case 'TEXT':
    default:
      return 'bg-[#dcfce7] text-[#16a34a]'
  }
}
