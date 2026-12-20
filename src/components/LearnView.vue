<script setup lang="ts">
import { ref, watch } from 'vue'
import LearnHub from './LearnHub.vue'
import MicroLessonPlayer from './MicroLessonPlayer.vue'
import PuzzleSession from './PuzzleSession.vue'
import TrainingLabs from './TrainingLabs.vue'
import type { LabKind, MicroLesson, PuzzleItem } from '../core/types'

const props = defineProps<{
  launchLab?: { kind: LabKind; fen?: string; nonce: number } | null
  homeNonce?: number
}>()

const emit = defineEmits<{
  (e: 'open-studio', fen: string): void
}>()

type ViewState =
  | { name: 'hub' }
  | { name: 'lesson'; lesson: MicroLesson }
  | { name: 'puzzles'; puzzles: PuzzleItem[]; blindMode: boolean; startIndex: number }
  | { name: 'lab'; kind: LabKind; fen?: string }

const view = ref<ViewState>({ name: 'hub' })

watch(
  () => props.launchLab?.nonce,
  () => {
    if (props.launchLab) {
      view.value = {
        name: 'lab',
        kind: props.launchLab.kind,
        fen: props.launchLab.fen,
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
    @start-lab="(kind) => (view = { name: 'lab', kind })"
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

  <TrainingLabs
    v-else-if="view.name === 'lab'"
    :kind="view.kind"
    :initial-fen="view.fen"
    @back="goHub"
    @open-studio="(fen) => emit('open-studio', fen)"
  />
</template>
