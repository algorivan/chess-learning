export type SoundEffect = 'move' | 'capture' | 'check' | 'wrong' | 'solve' | 'tick'

let audioCtx: AudioContext | null = null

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
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

export function playSound(effect: SoundEffect, enabled: boolean): void {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return

  try {
    switch (effect) {
      case 'move':
        // Soft wooden piece placement
        playTone(ctx, 220, 0.06, 'triangle', 0.14, 0, 125)
        break
      case 'capture':
        // Crisp double-knock capture
        playTone(ctx, 290, 0.055, 'triangle', 0.18, 0, 110)
        playTone(ctx, 180, 0.07, 'sine', 0.12, 0.025, 85)
        break
      case 'check':
        // Subtle two-tone alert
        playTone(ctx, 520, 0.08, 'sine', 0.13, 0)
        playTone(ctx, 680, 0.11, 'sine', 0.11, 0.065)
        break
      case 'wrong':
        // Gentle low muted thud
        playTone(ctx, 165, 0.14, 'sawtooth', 0.06, 0, 115)
        break
      case 'solve':
        // Warm ascending triad chime (C5 - E5 - G5)
        playTone(ctx, 523.25, 0.16, 'sine', 0.11, 0)
        playTone(ctx, 659.25, 0.18, 'sine', 0.11, 0.09)
        playTone(ctx, 783.99, 0.28, 'sine', 0.13, 0.18)
        break
      case 'tick':
        playTone(ctx, 420, 0.035, 'sine', 0.06, 0)
        break
    }
  } catch {
    // Ignore audio sandbox errors
  }
}
