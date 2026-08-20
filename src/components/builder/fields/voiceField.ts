import type { FieldSettings } from '../../../forms/types'

export const DEFAULT_VOICE_LABEL = 'Enregistrez un message vocal'
export const DEFAULT_VOICE_BUTTON_LABEL = 'Enregistrer'

export function resolveVoiceButtonLabel(
  settings: FieldSettings | null | undefined,
): string {
  const custom = settings?.buttonLabel?.trim()
  return custom || DEFAULT_VOICE_BUTTON_LABEL
}

export type VoiceValue = {
  mimeType: string
  durationMs: number
  dataUrl: string
  /** Transcription (navigateur / IA) si activée. */
  transcript?: string
}

export function parseVoiceValue(raw: string | null | undefined): VoiceValue | null {
  if (!raw?.trim()) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof (parsed as VoiceValue).dataUrl === 'string' &&
      (parsed as VoiceValue).dataUrl.startsWith('data:audio')
    ) {
      const voice = parsed as VoiceValue
      return {
        ...voice,
        transcript:
          typeof voice.transcript === 'string' ? voice.transcript : undefined,
      }
    }
  } catch {
    // ignore
  }
  return null
}

export function serializeVoiceValue(value: VoiceValue): string {
  return JSON.stringify(value)
}

export function formatVoiceDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/** Taille minimale d’un blob audio « réel » (évite les webm vides / 0:00). */
export function isUsableAudioBlob(blob: Blob, durationMs: number): boolean {
  if (!blob || blob.size < 256) return false
  // ~1 Ko/s en opus compressé est déjà généreux pour un silence ; en dessous = quasi vide.
  const minByDuration = Math.max(512, Math.floor(durationMs / 8))
  return blob.size >= Math.min(minByDuration, 8_000)
}

/** Encode des échantillons mono float32 en WAV PCM 16-bit (lecture fiable navigateur). */
export function encodeWavBlob(
  chunks: Float32Array[],
  sampleRate: number,
): Blob {
  let total = 0
  for (const chunk of chunks) total += chunk.length
  const samples = new Float32Array(total)
  let offset = 0
  for (const chunk of chunks) {
    samples.set(chunk, offset)
    offset += chunk.length
  }

  const bytesPerSample = 2
  const blockAlign = bytesPerSample
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample)
  const view = new DataView(buffer)

  const writeStr = (at: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(at + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * bytesPerSample, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 8 * bytesPerSample, true)
  writeStr(36, 'data')
  view.setUint32(40, samples.length * bytesPerSample, true)

  let cursor = 44
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0))
    view.setInt16(cursor, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    cursor += 2
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Lecture audio impossible'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Lecture audio impossible'))
    reader.readAsDataURL(blob)
  })
}
