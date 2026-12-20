<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  BarChart3,
  BookOpen,
  Brain,
  ChartNoAxesColumn,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  Download,
  Flame,
  Goal,
  Layers,
  Route,
  Search,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Upload,
} from 'lucide'
import Icon from './Icon.vue'
import piecesImg from '../assets/pieces.json'
import { pick, t } from '../core/i18n'
import { progressStore } from '../core/srs'
import { CURRICULUM_TIERS, MICRO_LESSONS, PLAYABLE_ENDGAMES } from '../data/curriculum'
import { MOTIF_LABELS, PUZZLES } from '../data/puzzles'
import type { LabKind, MicroLesson, PuzzleItem, TacticalMotif } from '../core/types'

const emit = defineEmits<{
  (e: 'start-lesson', lesson: MicroLesson): void
  (e: 'start-puzzles', payload: { puzzles: PuzzleItem[]; blindMode: boolean; startIndex?: number }): void
  (e: 'start-lab', lab: LabKind): void
}>()

type HubTab = 'path' | 'review' | 'labs' | 'progress'
const activeTab = ref<HubTab>('path')
const reviewDifficulty = ref<0 | 1 | 2 | 3>(0)
const importFeedback = ref('')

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

const motifStats = computed(() => progressStore.getMotifStats(PUZZLES))
const weakestMotif = computed(() => progressStore.getWeakestMotif(PUZZLES))

function tierLessons(tier: number) {
  return MICRO_LESSONS.filter((l) => l.tier === tier)
}

function tierPuzzles(tier: number) {
  return PUZZLES.filter((p) => p.tier === tier)
}

function tierMasteryPercent(tier: number): number {
  const lessons = tierLessons(tier)
  const puzzles = tierPuzzles(tier)
  const extraEndgames = tier === 5 ? PLAYABLE_ENDGAMES.length : 0
  const total = lessons.length + puzzles.length + extraEndgames
  if (!total) return 0
  const doneLessons = lessons.filter((l) =>
    progressStore.state.completedLessons.includes(l.id)
  ).length
  const donePuzzles = puzzles.filter((p) => progressStore.isPuzzleSolved(p.id)).length
  const doneEndgames = tier === 5 ? progressStore.state.completedEndgames.length : 0
  return Math.round(((doneLessons + donePuzzles + doneEndgames) / total) * 100)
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
  let queue = duePuzzleIds.value
    .map((id) => byId.get(id))
    .filter((p): p is PuzzleItem => Boolean(p))

  if (reviewDifficulty.value > 0) {
    const filtered = allPuzzles.value.filter(
      (p) => (p.difficulty ?? (p.tier <= 1 ? 1 : p.tier <= 3 ? 2 : 3)) === reviewDifficulty.value
    )
    if (filtered.length) queue = filtered
  }

  emit('start-puzzles', {
    puzzles: queue.length ? queue : PUZZLES,
    blindMode: true,
    startIndex: 0,
  })
}

function launchMotifDrills(motif: TacticalMotif) {
  const list = PUZZLES.filter((p) => p.motif === motif)
  if (!list.length) return
  emit('start-puzzles', { puzzles: list, blindMode: false, startIndex: 0 })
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

function downloadBackup() {
  const json = progressStore.exportProgressJson()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `chess-atelier-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function handleImportBackup(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const ok = progressStore.importProgressJson(await file.text())
  importFeedback.value = ok ? t('backupImported') : 'Invalid backup file'
  input.value = ''
}

const playLabs: { id: LabKind; titleKey: Parameters<typeof t>[0]; descKey: Parameters<typeof t>[0]; icon: typeof Route }[] = [
  { id: 'play', titleKey: 'labPlay', descKey: 'labPlayDesc', icon: Swords },
  { id: 'endgame', titleKey: 'labEndgame', descKey: 'labEndgameDesc', icon: Crown },
  { id: 'calculation', titleKey: 'labCalculation', descKey: 'labCalculationDesc', icon: Brain },
]

const analyzeLabs: { id: LabKind; titleKey: Parameters<typeof t>[0]; descKey: Parameters<typeof t>[0]; icon: typeof Route }[] = [
  { id: 'blunder', titleKey: 'labBlunder', descKey: 'labBlunderDesc', icon: Search },
  { id: 'threat', titleKey: 'labThreat', descKey: 'labThreatDesc', icon: Target },
  { id: 'candidate', titleKey: 'labCandidate', descKey: 'labCandidateDesc', icon: Route },
  { id: 'evaluate', titleKey: 'labEvaluate', descKey: 'labEvaluateDesc', icon: ChartNoAxesColumn },
  { id: 'guess', titleKey: 'labGuess', descKey: 'labGuessDesc', icon: Goal },
]

const pieceLookup = piecesImg as Record<string, string>
</script>

<template>
  <div class="hub-container">
    <!-- Compact Mastery Hero Banner -->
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

    <!-- Focused 4-Tab Learn Sub-Navigation -->
    <nav class="learn-subnav" role="tablist" aria-label="Learn sections">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'path'"
        :class="['subnav-btn', { active: activeTab === 'path' }]"
        @click="activeTab = 'path'"
      >
        <Icon :icon="Compass" :size="17" />
        <span>{{ t('tabPath') }}</span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'review'"
        :class="['subnav-btn', { active: activeTab === 'review' }]"
        @click="activeTab = 'review'"
      >
        <Icon :icon="Layers" :size="17" />
        <span>{{ t('tabReview') }}</span>
        <span class="subnav-badge">{{ duePuzzleIds.length }}</span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'labs'"
        :class="['subnav-btn', { active: activeTab === 'labs' }]"
        @click="activeTab = 'labs'"
      >
        <Icon :icon="Swords" :size="17" />
        <span>{{ t('tabLabs') }}</span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'progress'"
        :class="['subnav-btn', { active: activeTab === 'progress' }]"
        @click="activeTab = 'progress'"
      >
        <Icon :icon="BarChart3" :size="17" />
        <span>{{ t('tabProgress') }}</span>
      </button>
    </nav>

    <!-- TAB 1: 5-TIER CURRICULUM PATH -->
    <section v-if="activeTab === 'path'" class="hub-section">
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

            <button
              v-if="tier.tier === 5"
              type="button"
              class="tier-item-btn drill-btn"
              @click="emit('start-lab', 'endgame')"
            >
              <Icon :icon="Crown" :size="18" class="drill-icon" />
              <span class="item-label">
                {{ t('labEndgame') }} ({{ progressStore.state.completedEndgames.length }}/{{ PLAYABLE_ENDGAMES.length }})
              </span>
              <Icon :icon="ChevronRight" :size="17" class="muted-arrow" />
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- TAB 2: BLIND PATTERN REVIEW & PERSONAL MISTAKE DECK -->
    <section v-else-if="activeTab === 'review'" class="hub-section">
      <div class="review-launcher-card">
        <div>
          <h2>{{ t('dailyReview') }}</h2>
          <p class="section-sub">{{ t('dailyReviewDesc') }}</p>
        </div>
        <div class="chip-group">
          <button
            v-for="[d, key] in ([
              [0, 'difficultyAll'],
              [1, 'difficultyEasy'],
              [2, 'difficultyMed'],
              [3, 'difficultyHard'],
            ] as const)"
            :key="d"
            type="button"
            :class="['chip-btn', { active: reviewDifficulty === d }]"
            @click="reviewDifficulty = d"
          >
            {{ t(key) }}
          </button>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-primary" @click="launchBlindReview">
            <Icon :icon="Layers" :size="17" />
            <span>{{ t('startReview') }} ({{ duePuzzleIds.length }} {{ t('dueNow') }})</span>
          </button>
          <button
            v-if="weakestMotif"
            type="button"
            class="btn-secondary"
            @click="launchMotifDrills(weakestMotif)"
          >
            <Icon :icon="Target" :size="17" />
            <span>{{ t('trainWeakest') }}: {{ pick(MOTIF_LABELS[weakestMotif]) }}</span>
          </button>
        </div>
      </div>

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

    <!-- TAB 3: PLAY & ENGINE LABS -->
    <section v-else-if="activeTab === 'labs'" class="hub-section">
      <div class="section-head">
        <div>
          <h2>{{ t('focusedLabs') }}</h2>
          <p class="section-sub">{{ t('focusedLabsDesc') }}</p>
        </div>
      </div>

      <div class="labs-grid">
        <button
          v-for="lab in [...playLabs, ...analyzeLabs]"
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

    <!-- TAB 4: MOTIF MASTERY MATRIX & BACKUP -->
    <section v-else class="hub-section">
      <div class="section-head">
        <h2>{{ t('motifMatrix') }}</h2>
        <button
          v-if="weakestMotif"
          type="button"
          class="btn-primary compact-btn"
          @click="launchMotifDrills(weakestMotif)"
        >
          <Icon :icon="Target" :size="16" />
          <span>{{ t('trainWeakest') }}</span>
        </button>
      </div>

      <div class="motif-grid">
        <button
          v-for="row in motifStats"
          :key="row.motif"
          type="button"
          class="motif-card"
          @click="launchMotifDrills(row.motif)"
        >
          <div class="motif-card-head">
            <strong>{{ pick(MOTIF_LABELS[row.motif]) }}</strong>
            <span>{{ row.solved }} / {{ row.total }}</span>
          </div>
          <div class="progress-track small">
            <div
              class="progress-fill"
              :style="{ width: `${Math.round((row.solved / Math.max(1, row.total)) * 100)}%` }"
            />
          </div>
          <small v-if="row.attempts > 0">{{ t('accuracyLabel') }}: {{ row.accuracy }}%</small>
          <small v-else>0%</small>
        </button>
      </div>

      <div class="backup-bar">
        <button type="button" class="btn-secondary" @click="downloadBackup">
          <Icon :icon="Download" :size="16" />
          <span>{{ t('exportProgress') }}</span>
        </button>
        <label class="btn-secondary file-btn">
          <Icon :icon="Upload" :size="16" />
          <span>{{ t('importProgress') }}</span>
          <input type="file" accept=".json" hidden @change="handleImportBackup" />
        </label>
        <span v-if="importFeedback" class="status-note">{{ importFeedback }}</span>
      </div>
    </section>
  </div>
</template>
