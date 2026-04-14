import { shallowRef, onUnmounted, type Ref, type ShallowRef } from 'vue'
import * as THREE from 'three'
import type { GeometriesState } from './useGeometries'

export interface UseInteractionOptions {
  containerRef: Ref<HTMLDivElement | null>
  raycaster: ShallowRef<THREE.Raycaster | null>
  mouse: ShallowRef<THREE.Vector2 | null>
  camera: ShallowRef<THREE.PerspectiveCamera | null>
  geometries: Ref<GeometriesState>
  renderer: ShallowRef<THREE.WebGLRenderer | null>
}

export interface UseInteractionReturn {
  selectedObject: ShallowRef<THREE.Mesh | null>
  setupInteraction: () => void
  cleanupInteraction: () => void
  clearSelection: () => void
}

export function useInteraction(options: UseInteractionOptions): UseInteractionReturn {
  const { containerRef, raycaster, mouse, camera, geometries, renderer } = options

  const selectedObject = shallowRef<THREE.Mesh | null>(null)
  let clickHandler: ((event: MouseEvent) => void) | null = null

  const getVisibleMeshes = (): THREE.Mesh[] => {
    const meshes: THREE.Mesh[] = []
    const state = geometries.value

    if (state.cube.visible && state.cube.object) meshes.push(state.cube.object)
    if (state.sphere.visible && state.sphere.object) meshes.push(state.sphere.object)
    if (state.torusKnot.visible && state.torusKnot.object) meshes.push(state.torusKnot.object)

    return meshes
  }

  const clearEmissive = (mesh: THREE.Mesh | null): void => {
    if (!mesh) return
    const material = mesh.material
    if (material && 'emissive' in material) {
      (material as THREE.MeshStandardMaterial).emissive.setHex(0x000000)
    }
  }

  const setEmissive = (mesh: THREE.Mesh | null): void => {
    if (!mesh) return
    const material = mesh.material
    if (material && 'emissive' in material) {
      (material as THREE.MeshStandardMaterial).emissive.setHex(0x333333)
    }
  }

  const onMouseClick = (event: MouseEvent): void => {
    const container = containerRef.value
    const raycasterInstance = raycaster.value
    const mouseInstance = mouse.value
    const cameraInstance = camera.value

    if (!container || !raycasterInstance || !mouseInstance || !cameraInstance) return

    const rect = container.getBoundingClientRect()
    mouseInstance.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouseInstance.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycasterInstance.setFromCamera(mouseInstance, cameraInstance)

    const meshes = getVisibleMeshes()
    const intersects = raycasterInstance.intersectObjects(meshes)

    clearEmissive(selectedObject.value)

    if (intersects.length > 0) {
      selectedObject.value = intersects[0].object as THREE.Mesh
      setEmissive(selectedObject.value)
    } else {
      selectedObject.value = null
    }
  }

  const clearSelection = (): void => {
    clearEmissive(selectedObject.value)
    selectedObject.value = null
  }

  const setupInteraction = (): void => {
    const rendererInstance = renderer.value
    if (!rendererInstance) return

    clickHandler = onMouseClick
    rendererInstance.domElement.addEventListener('click', clickHandler)
  }

  const cleanupInteraction = (): void => {
    const rendererInstance = renderer.value
    if (clickHandler && rendererInstance) {
      rendererInstance.domElement.removeEventListener('click', clickHandler)
      clickHandler = null
    }
    clearSelection()
  }

  onUnmounted(() => {
    cleanupInteraction()
  })

  return {
    selectedObject,
    setupInteraction,
    cleanupInteraction,
    clearSelection
  }
}
