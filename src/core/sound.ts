import { progressStore } from './srs'

export type SoundEffect =
  | 'pickup'
  | 'move'
  | 'capture'
  | 'castle'
  | 'check'
  | 'checkmate'
  | 'promote'
  | 'illegal'
  | 'wrong'
  | 'solve'
  | 'draw'
  | 'tick'

export const ALL_SOUND_EFFECTS: SoundEffect[] = [
  'pickup',
  'move',
  'capture',
  'castle',
  'check',
  'checkmate',
  'promote',
  'illegal',
  'wrong',
  'solve',
  'draw',
]

const EFFECT_GAIN: Record<SoundEffect, number> = {
  pickup: 0.45,
  move: 0.72,
  capture: 0.82,
  castle: 0.78,
  check: 0.85,
  checkmate: 0.92,
  promote: 0.85,
  illegal: 0.75,
  wrong: 0.72,
  solve: 0.85,
  draw: 0.75,
  tick: 0.5,
}

let audioCtx: AudioContext | null = null
const bufferCache = new Map<SoundEffect, AudioBuffer | 'missing'>()
const loadingSet = new Set<SoundEffect>()
let preloaded = false

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    if (!audioCtx) audioCtx = new Ctor()
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {})
    }
    return audioCtx
  } catch {
    return null
  }
}

function resolveSoundUrl(effect: SoundEffect): string {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL(`./sounds/${effect}.mp3`, document.baseURI).href
  }
  return `./sounds/${effect}.mp3`
}

async function fetchSoundBuffer(ctx: AudioContext, effect: SoundEffect): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(effect)
  if (cached === 'missing') return null
  if (cached) return cached
  if (loadingSet.has(effect)) return null

  loadingSet.add(effect)
  try {
    const res = await fetch(resolveSoundUrl(effect))
    if (!res.ok) {
      bufferCache.set(effect, 'missing')
      return null
    }
    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('text/html')) {
      bufferCache.set(effect, 'missing')
      return null
    }
    const arr = await res.arrayBuffer()
    const decoded = await ctx.decodeAudioData(arr)
    bufferCache.set(effect, decoded)
    return decoded
  } catch {
    bufferCache.set(effect, 'missing')
    return null
  } finally {
    loadingSet.delete(effect)
  }
}

/**
 * Background-preload available ElevenLabs MP3 assets after the first user interaction.
 * Any missing or failed file gracefully falls back to the procedural WebAudio synthesizer.
 */
export function preloadSounds(): void {
  if (preloaded || typeof window === 'undefined' || typeof fetch === 'undefined') return
  const ctx = getContext()
  if (!ctx) return
  preloaded = true
  for (const eff of ALL_SOUND_EFFECTS) {
    void fetchSoundBuffer(ctx, eff)
  }
}

// ==================== PROCEDURAL WEBAUDIO FALLBACK SYNTHESIZER ====================

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFreq?: number
) {
  const now = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
  }

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.025)
}

function playWoodKnock(
  ctx: AudioContext,
  delay: number,
  baseFreq: number,
  gainPeak: number,
  crispness = 1400
) {
  const now = ctx.currentTime + delay
  // Filtered short noise transient (wooden contact click)
  const sampleLen = Math.floor(ctx.sampleRate * 0.035)
  const noiseBuf = ctx.createBuffer(1, sampleLen, ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < sampleLen; i++) {
    const env = Math.pow(1 - i / sampleLen, 3)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(crispness, now)
  filter.Q.setValueAtTime(2.2, now)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(gainPeak, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  src.start(now)

  // Resonant wooden body thump
  playTone(ctx, baseFreq, 0.065, 'triangle', gainPeak * 0.85, delay, baseFreq * 0.52)
}

export function synthesizeFallback(ctx: AudioContext, effect: SoundEffect): void {
  switch (effect) {
    case 'pickup':
      playWoodKnock(ctx, 0, 340, 0.11, 1800)
      break
    case 'move':
      playWoodKnock(ctx, 0, 215, 0.22, 1150)
      break
    case 'capture':
      playWoodKnock(ctx, 0, 290, 0.3, 1650)
      playWoodKnock(ctx, 0.032, 165, 0.2, 850)
      break
    case 'castle':
      // King placement followed immediately by Rook placement
      playWoodKnock(ctx, 0, 215, 0.22, 1200)
      playWoodKnock(ctx, 0.11, 250, 0.24, 1400)
      break
    case 'check':
      playWoodKnock(ctx, 0, 230, 0.18, 1200)
      playTone(ctx, 587.33, 0.09, 'sine', 0.15, 0.03)
      playTone(ctx, 783.99, 0.16, 'triangle', 0.14, 0.1)
      break
    case 'checkmate':
      // Dramatic victorious brass/piano-like triad cadence
      playWoodKnock(ctx, 0, 250, 0.24, 1500)
      playTone(ctx, 261.63, 0.45, 'triangle', 0.14, 0.04)
      playTone(ctx, 329.63, 0.42, 'sine', 0.12, 0.1)
      playTone(ctx, 392.0, 0.42, 'sine', 0.13, 0.17)
      playTone(ctx, 523.25, 0.58, 'triangle', 0.16, 0.24)
      break
    case 'promote':
      // Sparkling ascending arpeggio
      playTone(ctx, 523.25, 0.11, 'sine', 0.12, 0)
      playTone(ctx, 659.25, 0.12, 'sine', 0.13, 0.07)
      playTone(ctx, 783.99, 0.14, 'sine', 0.14, 0.14)
      playTone(ctx, 1046.5, 0.28, 'triangle', 0.15, 0.21)
      break
    case 'illegal':
      // Distinct double muted warning buzz
      playTone(ctx, 170, 0.085, 'triangle', 0.14, 0, 125)
      playTone(ctx, 145, 0.12, 'sawtooth', 0.07, 0.09, 105)
      break
    case 'wrong':
      // Gentle downward minor-third coaching cue
      playTone(ctx, 260, 0.12, 'triangle', 0.11, 0, 235)
      playTone(ctx, 210, 0.18, 'sine', 0.1, 0.1, 185)
      break
    case 'solve':
      // Warm ascending major triad chime (C5 - E5 - G5)
      playTone(ctx, 523.25, 0.16, 'sine', 0.12, 0)
      playTone(ctx, 659.25, 0.18, 'sine', 0.12, 0.085)
      playTone(ctx, 783.99, 0.3, 'triangle', 0.14, 0.17)
      break
    case 'draw':
      // Calm neutral two-note resolution
      playTone(ctx, 392.0, 0.18, 'sine', 0.11, 0)
      playTone(ctx, 349.23, 0.28, 'sine', 0.1, 0.14)
      break
    case 'tick':
      playTone(ctx, 440, 0.035, 'sine', 0.06, 0)
      break
  }
}

/**
 * Play a sound effect: uses cached ElevenLabs MP3 AudioBuffer when available,
 * and seamlessly falls back to the built-in procedural WebAudio generator.
 */
export function playSound(effect: SoundEffect, enabled: boolean): void {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return

  // Kick off background preloading on first audio playback
  if (!preloaded) preloadSounds()

  try {
    const masterVolume = Math.max(0, Math.min(1, progressStore.state.prefs.volume ?? 0.85))
    if (masterVolume <= 0.01) return

    const useSynthOnly = progressStore.state.prefs.audioSource === 'synth'
    const cached = useSynthOnly ? 'missing' : bufferCache.get(effect)
    if (cached && cached !== 'missing') {
      const src = ctx.createBufferSource()
      src.buffer = cached
      const gain = ctx.createGain()
      gain.gain.value = (EFFECT_GAIN[effect] ?? 0.8) * masterVolume
      src.connect(gain)
      gain.connect(ctx.destination)
      src.start(0)
      return
    }

    // Play procedural fallback immediately (zero latency!) while triggering async fetch for next time
    synthesizeFallback(ctx, effect)
    if (!useSynthOnly && !cached) {
      void fetchSoundBuffer(ctx, effect)
    }
  } catch {
    // Ignore audio sandbox errors
  }
}

export interface MoveAudioInfo {
  san: string
  captured?: string
  promotion?: string
  flags?: string
}

export interface GameAudioState {
  isCheckmate(): boolean
  isStalemate(): boolean
  isDraw(): boolean
  isCheck(): boolean
}

/**
 * Determines the most specific chess condition sound for a played move.
 */
export function pickMoveSoundEffect(
  move: MoveAudioInfo,
  gameAfter?: GameAudioState
): SoundEffect {
  if (gameAfter?.isCheckmate() || move.san.endsWith('#')) return 'checkmate'
  if (gameAfter?.isStalemate() || gameAfter?.isDraw()) return 'draw'
  if (move.promotion || move.san.includes('=')) return 'promote'
  if (gameAfter?.isCheck() || move.san.includes('+')) return 'check'
  if (move.flags?.includes('k') || move.flags?.includes('q') || move.san.startsWith('O-O')) {
    return 'castle'
  }
  if (move.captured || move.san.includes('x')) return 'capture'
  return 'move'
}

export function playMoveSound(
  move: MoveAudioInfo,
  enabled: boolean,
  gameAfter?: GameAudioState
): SoundEffect {
  const eff = pickMoveSoundEffect(move, gameAfter)
  playSound(eff, enabled)
  return eff
}
