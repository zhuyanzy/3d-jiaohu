<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      @toggle-geometry="toggleGeometry"
      @update-speed="updateSpeed"
      @change-layout="setLayoutMode"
      @export-json="exportJSON"
      @export-png="exportPNG"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'
import * as THREE from 'three'
import ControlPanel from './ControlPanel.vue'
import { useThree } from '../composables/useThree'
import { useGeometries } from '../composables/useGeometries'
import { useAnimation } from '../composables/useAnimation'
import { useSceneEffects } from '../composables/useSceneEffects'
import { useInteraction } from '../composables/useInteraction'
import { useExport } from '../composables/useExport'


const group = shallowRef<THREE.Group | null>(null)

const {
  containerRef,
  scene,
  camera,
  renderer,
  controls,
  composer,
  raycaster,
  mouse,
  isInitialized,
  init: initThree,
  dispose: disposeThree
} = useThree({
  enableBloom: true,
  bloomStrength: 0.5,
  bloomRadius: 0.4,
  bloomThreshold: 0.85
})

const {
  geometries,
  layoutMode,
  createGeometries,
  toggleGeometry,
  setLayoutMode,
  dispose: disposeGeometries
} = useGeometries({
  group
})

const {
  particleSystem,
  starField,
  createParticleRing,
  createStarField,
  createGroundReflection,
  dispose: disposeSceneEffects
} = useSceneEffects({
  scene
})

const {
  animationSpeed,
  start: startAnimation,
  stop: stopAnimation,
  updateSpeed
} = useAnimation({
  scene,
  camera,
  renderer,
  controls,
  composer,
  geometries,
  group,
  particleSystem,
  starField
})

const { setupInteraction, cleanupInteraction } = useInteraction({
  containerRef,
  raycaster,
  mouse,
  camera,
  geometries,
  renderer
})

const { exportJSON, exportPNG } = useExport({
  renderer,
  scene,
  camera,
  geometries,
  layoutMode,
  animationSpeed
})

const initScene = (): void => {
  if (!containerRef.value || isInitialized.value) return

  initThree()

  const sceneInstance = scene.value
  if (!sceneInstance) return

  const groupInstance = new THREE.Group()
  group.value = groupInstance
  sceneInstance.add(groupInstance)

  createGeometries()
  createParticleRing()
  createStarField()
  createGroundReflection()
  setupInteraction()
  startAnimation()
}

const disposeScene = (): void => {
  stopAnimation()
  cleanupInteraction()
  disposeSceneEffects()
  disposeGeometries()

  const groupInstance = group.value
  const sceneInstance = scene.value
  if (groupInstance && sceneInstance) {
    sceneInstance.remove(groupInstance)
    group.value = null
  }

  disposeThree()
}

onMounted(() => {
  initScene()
})

onUnmounted(() => {
  disposeScene()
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
