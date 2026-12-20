<script setup lang="ts">
import { computed } from 'vue'
import {
  BookOpen,
  Brain,
  ChartNoAxesColumn,
  CheckCircle2,
  ChevronRight,
  Flame,
  Goal,
  Layers,
  Route,
  Search,
  Sparkles,
  Swords,
  Target,
  Trash2,
} from 'lucide'
import Icon from './Icon.vue'
import piecesImg from '../assets/pieces.json'
import { pick, t } from '../core/i18n'
import { progressStore } from '../core/srs'
import { CURRICULUM_TIERS, MICRO_LESSONS } from '../data/curriculum'
import { PUZZLES } from '../data/puzzles'
import type { LabKind, MicroLesson, PuzzleItem } from '../core/types'

const emit = defineEmits<{
  (e: 'start-lesson', lesson: MicroLesson): void
  (e: 'start-puzzles', payload: { puzzles: PuzzleItem[]; blindMode: boolean; startIndex?: number }): void
  (e: 'start-lab', lab: LabKind): void
}>()

const allPuzzles = computed<PuzzleItem[]>(() => [
  ...progressStore.state.personalPuzzles,
  ...PUZZLES,
])

const duePuzzleIds = computed(() =>
  progressStore.getDuePuzzleIds(allPuzzles.value.map((p) => p.id))
)

const totalSolvedCount = computed(
  () => allPuzzles.value.filter((p) => progressStore.isPuzzleSolved(p.id)).length
)

const nextRecommendedLesson = computed(
  () =>
    MICRO_LESSONS.find(
      (l) => !progressStore.state.completedLessons.includes(l.id)
    ) ?? null
)

function tierLessons(tier: number) {
  return MICRO_LESSONS.filter((l) => l.tier === tier)
}

function tierPuzzles(tier: number) {
  return PUZZLES.filter((p) => p.tier === tier)
}

function tierMasteryPercent(tier: number): number {
  const lessons = tierLessons(tier)
  const puzzles = tierPuzzles(tier)
  const total = lessons.length + puzzles.length
  if (!total) return 0
  const doneLessons = lessons.filter((l) =>
    progressStore.state.completedLessons.includes(l.id)
  ).length
  const donePuzzles = puzzles.filter((p) => progressStore.isPuzzleSolved(p.id)).length
  return Math.round(((doneLessons + donePuzzles) / total) * 100)
}

function handleContinue() {
  if (nextRecommendedLesson.value) {
    emit('start-lesson', nextRecommendedLesson.value)
    return
  }
  launchBlindReview()
}

function launchBlindReview() {
  const byId = new Map(allPuzzles.value.map((p) => [p.id, p]))
  const queue = duePuzzleIds.value
    .map((id) => byId.get(id))
    .filter((p): p is PuzzleItem => Boolean(p))
  emit('start-puzzles', {
    puzzles: queue.length ? queue : PUZZLES,
    blindMode: true,
    startIndex: 0,
  })
}

function launchTierDrills(tier: number) {
  const list = tierPuzzles(tier)
  if (!list.length) return
  const firstUnsolved = list.findIndex((p) => !progressStore.isPuzzleSolved(p.id))
  emit('start-puzzles', {
    puzzles: list,
    blindMode: false,
    startIndex: firstUnsolved >= 0 ? firstUnsolved : 0,
  })
}

const labs: { id: LabKind; titleKey: Parameters<typeof t>[0]; descKey: Parameters<typeof t>[0]; icon: typeof Route }[] = [
  { id: 'blunder', titleKey: 'labBlunder', descKey: 'labBlunderDesc', icon: Search },
  { id: 'threat', titleKey: 'labThreat', descKey: 'labThreatDesc', icon: Target },
  { id: 'candidate', titleKey: 'labCandidate', descKey: 'labCandidateDesc', icon: Route },
  { id: 'calculation', titleKey: 'labCalculation', descKey: 'labCalculationDesc', icon: Brain },
  { id: 'evaluate', titleKey: 'labEvaluate', descKey: 'labEvaluateDesc', icon: ChartNoAxesColumn },
  { id: 'play', titleKey: 'labPlay', descKey: 'labPlayDesc', icon: Swords },
  { id: 'guess', titleKey: 'labGuess', descKey: 'labGuessDesc', icon: Goal },
]

const pieceLookup = piecesImg as Record<string, string>
</script>

<template>
  <div class="hub-container">
    <!-- Hero Mastery Banner -->
    <section class="hub-hero">
      <div class="hero-copy">
        <span class="eyebrow">Sense · Plan · Execute · Reflect · Retain</span>
        <h1>{{ t('hubWelcome') }}</h1>
        <p>{{ t('hubSubtitle') }}</p>
        <div class="hero-actions">
          <button type="button" class="btn-primary" @click="handleContinue">
            <Icon :icon="Sparkles" :size="17" />
            <span>
              {{
                progressStore.state.completedLessons.length
                  ? t('continueLearning')
                  : t('startLearning')
              }}
            </span>
          </button>
          <button type="button" class="btn-secondary hero-srs" @click="launchBlindReview">
            <Icon :icon="Layers" :size="17" />
            <span>{{ t('dailyReview') }}</span>
            <span class="pill-count">{{ duePuzzleIds.length }} {{ t('dueNow') }}</span>
          </button>
        </div>
      </div>

      <div class="hero-stats">
        <div class="stat-card">
          <Icon :icon="Flame" :size="20" class="stat-icon warm" />
          <strong>{{ progressStore.state.dailyStreak.count }}</strong>
          <span>{{ t('streak') }}</span>
        </div>
        <div class="stat-card">
          <Icon :icon="BookOpen" :size="20" class="stat-icon green" />
          <strong>
            {{ progressStore.state.completedLessons.length }} / {{ MICRO_LESSONS.length }}
          </strong>
          <span>{{ t('lessonsLabel') }}</span>
        </div>
        <div class="stat-card">
          <Icon :icon="CheckCircle2" :size="20" class="stat-icon red" />
          <strong>{{ totalSolvedCount }} / {{ allPuzzles.length }}</strong>
          <span>{{ t('solvedTotal') }}</span>
        </div>
      </div>
    </section>

    <!-- 5-Tier Curriculum Path -->
    <section class="hub-section">
      <div class="section-head">
        <h2>{{ t('skillTree') }}</h2>
      </div>
      <div class="tiers-grid">
        <article
          v-for="tier in CURRICULUM_TIERS"
          :key="tier.tier"
          class="tier-card"
        >
          <div class="tier-header">
            <span class="tier-badge">{{ pick(tier.badge) }}</span>
            <span class="tier-pct">{{ tierMasteryPercent(tier.tier) }}%</span>
          </div>
          <h3>{{ t(tier.titleKey) }}</h3>
          <p class="tier-desc">{{ t(tier.descKey) }}</p>

          <div class="progress-track small" aria-hidden="true">
            <div
              class="progress-fill"
              :style="{ width: `${tierMasteryPercent(tier.tier)}%` }"
            />
          </div>

          <div class="tier-items">
            <button
              v-for="lesson in tierLessons(tier.tier)"
              :key="lesson.id"
              type="button"
              class="tier-item-btn"
              @click="emit('start-lesson', lesson)"
            >
              <img :src="pieceLookup[lesson.icon]" alt="" class="mini-piece" />
              <span class="item-label">{{ pick(lesson.title) }}</span>
              <Icon
                v-if="progressStore.state.completedLessons.includes(lesson.id)"
                :icon="CheckCircle2"
                :size="17"
                class="done-check"
              />
              <Icon v-else :icon="ChevronRight" :size="17" class="muted-arrow" />
            </button>

            <button
              v-if="tierPuzzles(tier.tier).length"
              type="button"
              class="tier-item-btn drill-btn"
              @click="launchTierDrills(tier.tier)"
            >
              <Icon :icon="Target" :size="18" class="drill-icon" />
              <span class="item-label">
                {{ t('drillsLabel') }} ({{
                  tierPuzzles(tier.tier).filter((p) =>
                    progressStore.isPuzzleSolved(p.id)
                  ).length
                }}/{{ tierPuzzles(tier.tier).length }})
              </span>
              <Icon :icon="ChevronRight" :size="17" class="muted-arrow" />
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Personal Mistake Deck -->
    <section class="hub-section">
      <div class="section-head">
        <h2>{{ t('personalDeck') }}</h2>
        <button
          v-if="progressStore.state.personalPuzzles.length"
          type="button"
          class="btn-secondary compact"
          @click="
            emit('start-puzzles', {
              puzzles: progressStore.state.personalPuzzles,
              blindMode: true,
            })
          "
        >
          {{ t('startReview') }} ({{ progressStore.state.personalPuzzles.length }})
        </button>
      </div>
      <div v-if="!progressStore.state.personalPuzzles.length" class="empty-deck">
        <p>{{ t('personalDeckEmpty') }}</p>
      </div>
      <div v-else class="personal-deck-list">
        <div
          v-for="(p, i) in progressStore.state.personalPuzzles"
          :key="p.id"
          class="deck-row"
        >
          <button
            type="button"
            class="deck-item-btn"
            @click="
              emit('start-puzzles', {
                puzzles: progressStore.state.personalPuzzles,
                blindMode: true,
                startIndex: i,
              })
            "
          >
            <strong>{{ pick(p.title) }}</strong>
            <span>{{ pick(p.explanation) }}</span>
          </button>
          <button
            type="button"
            class="ghost-btn danger-text"
            aria-label="Remove puzzle"
            @click="progressStore.removePersonalPuzzle(p.id)"
          >
            <Icon :icon="Trash2" :size="16" />
          </button>
        </div>
      </div>
    </section>

    <!-- Thinking & Engine Labs -->
    <section class="hub-section">
      <div class="section-head">
        <div>
          <h2>{{ t('focusedLabs') }}</h2>
          <p class="section-sub">{{ t('focusedLabsDesc') }}</p>
        </div>
      </div>
      <div class="labs-grid">
        <button
          v-for="lab in labs"
          :key="lab.id"
          type="button"
          class="lab-card"
          @click="emit('start-lab', lab.id)"
        >
          <div class="lab-icon-wrap">
            <Icon :icon="lab.icon" :size="22" />
          </div>
          <div class="lab-copy">
            <strong>{{ t(lab.titleKey) }}</strong>
            <span>{{ t(lab.descKey) }}</span>
          </div>
          <Icon :icon="ChevronRight" :size="18" class="muted-arrow" />
        </button>
      </div>
    </section>
  </div>
</template>
