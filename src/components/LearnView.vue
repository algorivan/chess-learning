<script setup lang="ts">
import { ref, watch } from 'vue'
import LearnHub from './LearnHub.vue'
import MicroLessonPlayer from './MicroLessonPlayer.vue'
import PuzzleSession from './PuzzleSession.vue'
import TrainingLabs from './TrainingLabs.vue'
import EndgameDrillLab from './labs/EndgameDrillLab.vue'
import type { LabKind, MicroLesson, PuzzleItem } from '../core/types'

const props = defineProps<{
  launchLab?: { kind: LabKind; fen?: string; pgn?: string; nonce: number } | null
  homeNonce?: number
}>()

const emit = defineEmits<{
  (e: 'open-studio', fen: string): void
}>()

type ViewState =
  | { name: 'hub' }
  | { name: 'lesson'; lesson: MicroLesson }
  | { name: 'puzzles'; puzzles: PuzzleItem[]; blindMode: boolean; startIndex: number }
  | { name: 'endgame' }
  | { name: 'lab'; kind: LabKind; fen?: string; pgn?: string }

const view = ref<ViewState>({ name: 'hub' })

watch(
  () => props.launchLab?.nonce,
  () => {
    if (props.launchLab) {
      if (props.launchLab.kind === 'endgame') {
        view.value = { name: 'endgame' }
      } else {
        view.value = {
          name: 'lab',
          kind: props.launchLab.kind,
          fen: props.launchLab.fen,
          pgn: props.launchLab.pgn,
        }
      }
    }
  }
)

watch(
  () => props.homeNonce,
  () => {
    view.value = { name: 'hub' }
  }
)

function goHub() {
  view.value = { name: 'hub' }
}

function handleStartLab(kind: LabKind) {
  if (kind === 'endgame') {
    view.value = { name: 'endgame' }
  } else {
    view.value = { name: 'lab', kind }
  }
}

function handleAnalyzePgn(pgn: string) {
  view.value = { name: 'lab', kind: 'blunder', pgn }
}
</script>

<template>
  <LearnHub
    v-if="view.name === 'hub'"
    @start-lesson="(lesson) => (view = { name: 'lesson', lesson })"
    @start-puzzles="
      (p) =>
        (view = {
          name: 'puzzles',
          puzzles: p.puzzles,
          blindMode: p.blindMode,
          startIndex: p.startIndex ?? 0,
        })
    "
    @start-lab="handleStartLab"
  />

  <MicroLessonPlayer
    v-else-if="view.name === 'lesson'"
    :lesson="view.lesson"
    @back="goHub"
    @open-studio="(fen) => emit('open-studio', fen)"
  />

  <PuzzleSession
    v-else-if="view.name === 'puzzles'"
    :puzzles="view.puzzles"
    :blind-mode="view.blindMode"
    :start-index="view.startIndex"
    @back="goHub"
    @open-studio="(fen) => emit('open-studio', fen)"
  />

  <EndgameDrillLab
    v-else-if="view.name === 'endgame'"
    @back="goHub"
    @open-studio="(fen) => emit('open-studio', fen)"
  />

  <TrainingLabs
    v-else-if="view.name === 'lab'"
    :kind="view.kind"
    :initial-fen="view.fen"
    :initial-pgn="view.pgn"
    @back="goHub"
    @open-studio="(fen) => emit('open-studio', fen)"
    @analyze-pgn="handleAnalyzePgn"
  />
</template>
