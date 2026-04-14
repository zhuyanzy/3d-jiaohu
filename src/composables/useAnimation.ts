import { ref, onUnmounted, type Ref, type ShallowRef } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import type { GeometriesState } from './useGeometries'

export interface AnimationState {
  cube: { rotationX: number; rotationY: number }
  sphere: { rotationY: number }
  torusKnot: { rotationX: number; rotationY: number }
}

export interface UseAnimationOptions {
  scene: ShallowRef<THREE.Scene | null>
  camera: ShallowRef<THREE.PerspectiveCamera | null>
  renderer: ShallowRef<THREE.WebGLRenderer | null>
  controls: ShallowRef<OrbitControls | null>
  composer: ShallowRef<EffectComposer | null>
  geometries: Ref<GeometriesState>
  group: ShallowRef<THREE.Group | null>
  particleSystem: ShallowRef<THREE.Points | null>
  starField: ShallowRef<THREE.Points | null>
}

export interface UseAnimationReturn {
  animationSpeed: Ref<number>
  isRunning: Ref<boolean>
  animationId: Ref<number | null>
  start: () => void
  stop: () => void
  updateSpeed: (speed: number) => void
}

const animationConfig: AnimationState = {
  cube: { rotationX: 0.005, rotationY: 0.01 },
  sphere: { rotationY: 0.008 },
  torusKnot: { rotationX: 0.003, rotationY: 0.012 }
}

export function useAnimation(options: UseAnimationOptions): UseAnimationReturn {
  const {
    scene,
    camera,
    renderer,
    controls,
    composer,
    geometries,
    group,
    particleSystem,
    starField
  } = options

  const animationSpeed = ref(1)
  const isRunning = ref(false)
  const animationId = ref<number | null>(null)

  const animateGeometries = (speed: number): void => {
    const geoState = geometries.value
    const config = animationConfig

    if (geoState.cube.object && geoState.cube.visible) {
      geoState.cube.object.rotation.x += config.cube.rotationX * speed
      geoState.cube.object.rotation.y += config.cube.rotationY * speed
    }

    if (geoState.sphere.object && geoState.sphere.visible) {
      geoState.sphere.object.rotation.y += config.sphere.rotationY * speed
    }

    if (geoState.torusKnot.object && geoState.torusKnot.visible) {
      geoState.torusKnot.object.rotation.x += config.torusKnot.rotationX * speed
      geoState.torusKnot.object.rotation.y += config.torusKnot.rotationY * speed
    }
  }

  const animateEffects = (speed: number): void => {
    const particles = particleSystem.value
    const stars = starField.value
    const groupInstance = group.value

    if (particles) {
      particles.rotation.y += 0.001 * speed
      particles.rotation.x += 0.0005 * speed
    }

    if (stars) {
      stars.rotation.y += 0.0001 * speed
    }

    if (groupInstance) {
      groupInstance.rotation.y += 0.002 * speed
    }
  }

  const render = (): void => {
    const controlsInstance = controls.value
    const composerInstance = composer.value
    const rendererInstance = renderer.value
    const sceneInstance = scene.value
    const cameraInstance = camera.value

    if (controlsInstance) {
      controlsInstance.update()
    }

    if (composerInstance && sceneInstance && cameraInstance) {
      composerInstance.render()
    } else if (rendererInstance && sceneInstance && cameraInstance) {
      rendererInstance.render(sceneInstance, cameraInstance)
    }
  }

  const animate = (): void => {
    if (!isRunning.value) return

    const speed = animationSpeed.value

    animateGeometries(speed)
    animateEffects(speed)
    render()

    animationId.value = requestAnimationFrame(animate)
  }

  const start = (): void => {
    if (isRunning.value) return
    isRunning.value = true
    animate()
  }

  const stop = (): void => {
    isRunning.value = false
    if (animationId.value !== null) {
      cancelAnimationFrame(animationId.value)
      animationId.value = null
    }
  }

  const updateSpeed = (speed: number): void => {
    animationSpeed.value = speed
  }

  onUnmounted(() => {
    stop()
  })

  return {
    animationSpeed,
    isRunning,
    animationId,
    start,
    stop,
    updateSpeed
  }
}
