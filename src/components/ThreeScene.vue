<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      @toggle-geometry="handleToggleGeometry"
      @update-speed="updateSpeed"
      @change-layout="handleChangeLayout"
      @export-json="exportJSON"
      @export-png="exportPNG"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import ControlPanel from './ControlPanel.vue';
import { useThree } from '../composables/useThree';
import { useGeometry } from '../composables/useGeometry';
import { useSceneEffects } from '../composables/useSceneEffects';
import type { LayoutMode, GeometriesState } from '../composables/useGeometry';

const containerRef = ref<HTMLDivElement | null>(null);

const {
  scene,
  camera,
  renderer,
  initScene,
  startAnimationLoop,
  onAnimationFrame,
  getRendererDomElement
} = useThree(containerRef);

const {
  geometries,
  animationSpeed,
  layoutMode,
  createGeometries,
  toggleGeometry,
  updateSpeed,
  changeLayout,
  updateAnimations
} = useGeometry(scene, camera, getRendererDomElement);

const handleToggleGeometry = (type: string) => {
  toggleGeometry(type as keyof GeometriesState);
};

const handleChangeLayout = (mode: string) => {
  changeLayout(mode as LayoutMode);
};

const { createAllEffects, updateEffects } = useSceneEffects(scene);

const exportJSON = () => {
  const config = {
    layout: layoutMode.value,
    animationSpeed: animationSpeed.value,
    geometries: {
      cube: { visible: geometries.cube.visible, position: geometries.cube.object?.position },
      sphere: { visible: geometries.sphere.visible, position: geometries.sphere.object?.position },
      torusKnot: { visible: geometries.torusKnot.visible, position: geometries.torusKnot.object?.position }
    }
  };
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'scene-config.json';
  a.click();
  URL.revokeObjectURL(url);
};

const exportPNG = () => {
  if (!renderer.value || !scene.value || !camera.value) return;
  renderer.value.render(scene.value, camera.value);
  const dataURL = renderer.value.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = 'scene-screenshot.png';
  a.click();
};

onMounted(() => {
  initScene();
  createGeometries();
  createAllEffects();
  
  onAnimationFrame(() => {
    updateAnimations();
    updateEffects(animationSpeed.value);
  });
  
  startAnimationLoop();
});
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
