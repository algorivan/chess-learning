<script setup lang="ts">
import { computed } from 'vue'
import { Chess } from 'chess.js'
import piecesImg from '../assets/pieces.json'

const props = defineProps<{
  fen: string
  /** Which side's captured trophies to display ('w' = White player's captured Black pieces). */
  side: 'w' | 'b'
}>()

const START_COUNTS: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 }
const VALUES: Record<string, number> = { q: 9, r: 5, b: 3, n: 3, p: 1 }

const summary = computed(() => {
  let g: Chess
  try {
    g = new Chess(props.fen)
  } catch {
    return { pieces: [] as string[], advantage: 0 }
  }

  const remain = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 } as Record<string, number>,
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 } as Record<string, number>,
  }
  let matW = 0
  let matB = 0

  for (const row of g.board()) {
    for (const p of row) {
      if (!p || p.type === 'k') continue
      remain[p.color][p.type] = (remain[p.color][p.type] ?? 0) + 1
      if (p.color === 'w') matW += VALUES[p.type] ?? 0
      else matB += VALUES[p.type] ?? 0
    }
  }

  const enemy = props.side === 'w' ? 'b' : 'w'
  const captured: string[] = []
  for (const type of ['q', 'r', 'b', 'n', 'p']) {
    const missing = Math.max(0, START_COUNTS[type] - (remain[enemy][type] ?? 0))
    for (let i = 0; i < missing; i++) {
      captured.push(enemy === 'w' ? type.toUpperCase() : type)
    }
  }

  const diff = props.side === 'w' ? matW - matB : matB - matW
  return { pieces: captured, advantage: diff > 0 ? diff : 0 }
})

const pieceLookup = piecesImg as Record<string, string>
</script>

<template>
  <div class="captured-strip" :class="{ empty: !summary.pieces.length && !summary.advantage }">
    <div class="captured-icons">
      <img
        v-for="(code, idx) in summary.pieces"
        :key="`${code}-${idx}`"
        :src="pieceLookup[code]"
        alt=""
        class="captured-piece"
      />
    </div>
    <span v-if="summary.advantage > 0" class="material-diff">+{{ summary.advantage }}</span>
  </div>
</template>
