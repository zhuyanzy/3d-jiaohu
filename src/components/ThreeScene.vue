<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      @toggle-geometry="handleToggleGeometry"
      @update-speed="handleUpdateSpeed"
      @change-layout="handleChangeLayout"
      @export-json="handleExportJSON"
      @export-png="handleExportPNG"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useThree, useGeometry, useAnimation, useInteraction } from '@/composables'
import ControlPanel from './ControlPanel.vue'
import type { GeometryType, LayoutMode } from '@/types/three'

const containerRef = ref<HTMLDivElement | null>(null)

const { context, initScene, dispose: disposeThree } = useThree(containerRef)

const {
  geometries,
  group,
  initGeometries,
  applyLayout,
  toggleGeometry: toggleGeo,
  getMeshes,
  dispose: disposeGeometry
} = useGeometry()

const {
  animationSpeed,
  initEffects,
  startAnimation,
  stopAnimation,
  setAnimationSpeed,
  dispose: disposeAnimation
} = useAnimation(context, geometries, group)

const {
  layoutMode,
  bindEvents,
  unbindEvents,
  toggleGeometry: toggleInteraction,
  changeLayout: changeLayoutInteraction,
  exportJSON,
  exportPNG,
  dispose: disposeInteraction
} = useInteraction(context, geometries, getMeshes)

const handleToggleGeometry = (type: string): void => {
  toggleGeo(type as GeometryType)
  toggleInteraction(type as GeometryType)
}

const handleUpdateSpeed = (speed: number): void => {
  setAnimationSpeed(speed)
}

const handleChangeLayout = (mode: string): void => {
  changeLayoutInteraction(mode as LayoutMode, applyLayout)
}

const handleExportJSON = (): void => {
  exportJSON()
}

const handleExportPNG = (): void => {
  exportPNG()
}

const init = (): void => {
  const ctx = initScene()
  if (!ctx) return

  initGeometries(ctx)
  initEffects()
  bindEvents()
  startAnimation()
}

const cleanup = (): void => {
  stopAnimation()
  unbindEvents()
  disposeAnimation()
  disposeGeometry()
  disposeInteraction()
  disposeThree()
}

onMounted(() => {
  init()
})

onUnmounted(() => {
  cleanup()
})
</script>

<style scoped>
.scene-wrapper {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.three-container {
  width: 100%;
  height: 100%;
}
</style>
