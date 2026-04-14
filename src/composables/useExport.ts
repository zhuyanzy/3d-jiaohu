import { type ShallowRef, type Ref } from 'vue'
import * as THREE from 'three'
import type { GeometriesState } from './useGeometries'

export interface ExportConfig {
  layout: string
  animationSpeed: number
  geometries: {
    cube: { visible: boolean; position?: THREE.Vector3 }
    sphere: { visible: boolean; position?: THREE.Vector3 }
    torusKnot: { visible: boolean; position?: THREE.Vector3 }
  }
}

export interface UseExportOptions {
  renderer: ShallowRef<THREE.WebGLRenderer | null>
  scene: ShallowRef<THREE.Scene | null>
  camera: ShallowRef<THREE.PerspectiveCamera | null>
  geometries: Ref<GeometriesState>
  layoutMode: Ref<string>
  animationSpeed: Ref<number>
}

export interface UseExportReturn {
  exportJSON: () => void
  exportPNG: () => void
}

export function useExport(options: UseExportOptions): UseExportReturn {
  const { renderer, scene, camera, geometries, layoutMode, animationSpeed } = options

  const exportJSON = (): void => {
    const geoState = geometries.value

    const config: ExportConfig = {
      layout: layoutMode.value,
      animationSpeed: animationSpeed.value,
      geometries: {
        cube: {
          visible: geoState.cube.visible,
          position: geoState.cube.object?.position
        },
        sphere: {
          visible: geoState.sphere.visible,
          position: geoState.sphere.object?.position
        },
        torusKnot: {
          visible: geoState.torusKnot.visible,
          position: geoState.torusKnot.object?.position
        }
      }
    }

    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'scene-config.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPNG = (): void => {
    const rendererInstance = renderer.value
    const sceneInstance = scene.value
    const cameraInstance = camera.value

    if (!rendererInstance || !sceneInstance || !cameraInstance) return

    rendererInstance.render(sceneInstance, cameraInstance)
    const dataURL = rendererInstance.domElement.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataURL
    a.download = 'scene-screenshot.png'
    a.click()
  }

  return {
    exportJSON,
    exportPNG
  }
}
