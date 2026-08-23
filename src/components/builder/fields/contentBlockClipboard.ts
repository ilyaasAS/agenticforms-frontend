import type { EndingBlock } from '../ending/endingTypes'

export const CONTENT_BLOCK_CLIPBOARD_KIND = 'agenticforms/content-block-v1' as const

export type CopiedContentBlockData = {
  kind: typeof CONTENT_BLOCK_CLIPBOARD_KIND
  block: EndingBlock
  copiedAt: string
}

export function buildCopiedContentBlockData(block: EndingBlock): CopiedContentBlockData {
  return {
    kind: CONTENT_BLOCK_CLIPBOARD_KIND,
    block: {
      ...block,
      socialLinks: block.socialLinks ? block.socialLinks.map((link) => ({ ...link })) : undefined,
    },
    copiedAt: new Date().toISOString(),
  }
}

export function parseCopiedContentBlockData(raw: string): CopiedContentBlockData | null {
  try {
    const parsed = JSON.parse(raw) as CopiedContentBlockData
    if (parsed?.kind !== CONTENT_BLOCK_CLIPBOARD_KIND || !parsed.block?.id || !parsed.block?.type) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}
