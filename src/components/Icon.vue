<script setup lang="ts">
import { computed, h } from 'vue'
import type { IconNode } from 'lucide'

const props = withDefaults(
  defineProps<{
    icon: IconNode
    size?: number
    strokeWidth?: number
  }>(),
  {
    size: 19,
    strokeWidth: 1.85,
  }
)

const renderSvg = computed(() => () =>
  h(
    'svg',
    {
      viewBox: '0 0 24 24',
      width: props.size,
      height: props.size,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': props.strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      class: 'ui-icon',
    },
    props.icon.map(([tag, attrs]) => h(tag, attrs))
  )
)
</script>

<template>
  <component :is="renderSvg" />
</template>
