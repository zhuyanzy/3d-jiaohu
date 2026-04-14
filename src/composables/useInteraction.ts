import { ref, onUnmounted, type ShallowRef } from 'vue'
import * as THREE from 'three'
import type { ThreeContext, GeometryType, LayoutMode, GeometriesState } from '@/types/three'

type LayoutApplyFunction = (mode: LayoutMode) => void

export function useInteraction(
  context: ShallowRef<ThreeContext | null>,
  geometries: GeometriesState,
  getMeshes: () => THREE.Mesh[]
) {
  const layoutMode = ref<LayoutMode>('symmetric')
  const selectedObject = ref<THREE.Mesh | null>(null)

  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  const boundEvents: Array<{ element: HTMLElement | Window; event: string; handler: (e: Event) => void }> = []

  const onMouseClick = (event: Event): void => {
    if (!context.value) return

    const mouseEvent = event as MouseEvent
    const rect = context.value.container.getBoundingClientRect()
    mouse.x = ((mouseEvent.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((mouseEvent.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, context.value.camera)

    const meshes = getMeshes()
    const intersects = raycaster.intersectObjects(meshes)

    if (selectedObject.value) {
      const material = selectedObject.value.material as THREE.MeshStandardMaterial
      material.emissive.setHex(0x000000)
    }

    if (intersects.length > 0) {
      selectedObject.value = intersects[0].object as THREE.Mesh
      const material = selectedObject.value.material as THREE.MeshStandardMaterial
      material.emissive.setHex(0x333333)
    } else {
      selectedObject.value = null
    }
  }

  const onResize = (): void => {
    if (!context.value) return

    const { camera, renderer, composer, container } = context.value
    const width = container.clientWidth
    const height = container.clientHeight

    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
    composer.setSize(width, height)
  }

  const bindEvents = (): void => {
    if (!context.value) return

    const { renderer } = context.value

    renderer.domElement.addEventListener('click', onMouseClick)
    boundEvents.push({ element: renderer.domElement, event: 'click', handler: onMouseClick })

    window.addEventListener('resize', onResize)
    boundEvents.push({ element: window, event: 'resize', handler: onResize as (e: Event) => void })
  }

  const unbindEvents = (): void => {
    boundEvents.forEach(({ element, event, handler }) => {
      element.removeEventListener(event, handler)
    })
    boundEvents.length = 0
  }

  const toggleGeometry = (type: GeometryType): void => {
    const geo = geometries[type]
    if (geo.object) {
      geo.visible = !geo.visible
      geo.object.visible = geo.visible
    }
  }

  const changeLayout = (mode: LayoutMode, applyLayout: LayoutApplyFunction): void => {
    layoutMode.value = mode
    applyLayout(mode)
  }

  const exportJSON = (): void => {
    const config = {
      layout: layoutMode.value,
      geometries: {
        cube: {
          visible: geometries.cube.visible,
          position: geometries.cube.object?.position
        },
        sphere: {
          visible: geometries.sphere.visible,
          position: geometries.sphere.object?.position
        },
        torusKnot: {
          visible: geometries.torusKnot.visible,
          position: geometries.torusKnot.object?.position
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
    if (!context.value) return

    const { renderer, scene, camera } = context.value
    renderer.render(scene, camera)

    const dataURL = renderer.domElement.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataURL
    a.download = 'scene-screenshot.png'
    a.click()
  }

  const dispose = (): void => {
    unbindEvents()
    selectedObject.value = null
  }

  onUnmounted(() => {
    dispose()
  })

  return {
    layoutMode,
    selectedObject,
    bindEvents,
    unbindEvents,
    toggleGeometry,
    changeLayout,
    exportJSON,
    exportPNG,
    dispose
  }
}
