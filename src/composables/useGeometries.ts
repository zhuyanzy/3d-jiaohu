import { ref, shallowRef, computed, watch, type Ref, type ShallowRef, type ComputedRef } from 'vue'
import * as THREE from 'three'

export type GeometryType = 'cube' | 'sphere' | 'torusKnot'
export type LayoutMode = 'symmetric' | 'linear' | 'random'

export interface GeometryConfig {
  visible: boolean
  object: THREE.Mesh | null
}

export interface GeometriesState {
  cube: GeometryConfig
  sphere: GeometryConfig
  torusKnot: GeometryConfig
}

export interface GeometryMaterials {
  cube: THREE.MeshStandardMaterial
  sphere: THREE.MeshPhysicalMaterial
  torusKnot: THREE.MeshStandardMaterial
}

export interface UseGeometriesOptions {
  group: ShallowRef<THREE.Group | null>
}

export interface UseGeometriesReturn {
  geometries: Ref<GeometriesState>
  layoutMode: Ref<LayoutMode>
  materials: ShallowRef<GeometryMaterials | null>
  visibleMeshes: ComputedRef<THREE.Mesh[]>
  createGeometries: () => void
  applyLayout: (mode: LayoutMode) => void
  toggleGeometry: (type: string) => void
  setLayoutMode: (mode: string) => void
  getMeshByType: (type: GeometryType) => THREE.Mesh | null
  dispose: () => void
}

const createCube = (): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial } => {
  const geometry = new THREE.BoxGeometry(1.8, 1.8, 1.8)
  const material = new THREE.MeshStandardMaterial({
    color: 0xff8c00,
    metalness: 0.9,
    roughness: 0.15,
    envMapIntensity: 1.5
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = 'cube'
  return { mesh, material }
}

const createSphere = (): { mesh: THREE.Mesh; material: THREE.MeshPhysicalMaterial } => {
  const geometry = new THREE.SphereGeometry(1.2, 64, 64)
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x2196f3,
    metalness: 0.1,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = 'sphere'
  return { mesh, material }
}

const createTorusKnot = (): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial } => {
  const geometry = new THREE.TorusKnotGeometry(0.9, 0.3, 128, 32)
  const material = new THREE.MeshStandardMaterial({
    color: 0x9c27b0,
    metalness: 0.8,
    roughness: 0.2,
    envMapIntensity: 1.5
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = 'torusKnot'
  return { mesh, material }
}

const layoutConfigs: Record<LayoutMode, (cube: THREE.Mesh, sphere: THREE.Mesh, torusKnot: THREE.Mesh) => void> = {
  symmetric: (cube, sphere, torusKnot) => {
    cube.position.set(-3, 0, 0)
    sphere.position.set(0, 0, 0)
    torusKnot.position.set(3, 0, 0)
  },
  linear: (cube, sphere, torusKnot) => {
    cube.position.set(-4, 0, 0)
    sphere.position.set(0, 0, 0)
    torusKnot.position.set(4, 0, 0)
  },
  random: (cube, sphere, torusKnot) => {
    cube.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6)
    sphere.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6)
    torusKnot.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6)
  }
}

export function useGeometries(options: UseGeometriesOptions): UseGeometriesReturn {
  const { group } = options

  const geometries = ref<GeometriesState>({
    cube: { visible: true, object: null },
    sphere: { visible: true, object: null },
    torusKnot: { visible: true, object: null }
  })

  const layoutMode = ref<LayoutMode>('symmetric')
  const materials = shallowRef<GeometryMaterials | null>(null)

  const visibleMeshes = computed<THREE.Mesh[]>(() => {
    const meshes: THREE.Mesh[] = []
    const state = geometries.value

    if (state.cube.visible && state.cube.object) meshes.push(state.cube.object)
    if (state.sphere.visible && state.sphere.object) meshes.push(state.sphere.object)
    if (state.torusKnot.visible && state.torusKnot.object) meshes.push(state.torusKnot.object)

    return meshes
  })

  const createGeometries = (): void => {
    const groupInstance = group.value
    if (!groupInstance) return

    const cubeData = createCube()
    const sphereData = createSphere()
    const torusKnotData = createTorusKnot()

    materials.value = {
      cube: cubeData.material,
      sphere: sphereData.material,
      torusKnot: torusKnotData.material
    }

    geometries.value.cube.object = cubeData.mesh
    geometries.value.sphere.object = sphereData.mesh
    geometries.value.torusKnot.object = torusKnotData.mesh

    groupInstance.add(cubeData.mesh)
    groupInstance.add(sphereData.mesh)
    groupInstance.add(torusKnotData.mesh)

    applyLayout(layoutMode.value)
  }

  const applyLayout = (mode: LayoutMode): void => {
    const cube = geometries.value.cube.object
    const sphere = geometries.value.sphere.object
    const torusKnot = geometries.value.torusKnot.object

    if (!cube || !sphere || !torusKnot) return

    cube.rotation.set(0, 0, 0)
    sphere.rotation.set(0, 0, 0)
    torusKnot.rotation.set(0, 0, 0)

    layoutConfigs[mode](cube, sphere, torusKnot)
  }

  const toggleGeometry = (type: string): void => {
    const geo = geometries.value[type as GeometryType]
    if (geo && geo.object) {
      geo.visible = !geo.visible
      geo.object.visible = geo.visible
    }
  }

  const setLayoutMode = (mode: string): void => {
    const validMode = mode as LayoutMode
    layoutMode.value = validMode
    applyLayout(validMode)
  }

  const getMeshByType = (type: GeometryType): THREE.Mesh | null => {
    return geometries.value[type].object
  }

  const dispose = (): void => {
    const mats = materials.value
    if (mats) {
      mats.cube.dispose()
      mats.sphere.dispose()
      mats.torusKnot.dispose()
    }

    const disposeMesh = (mesh: THREE.Mesh | null) => {
      if (!mesh) return
      if (mesh.geometry) {
        mesh.geometry.dispose()
      }
    }

    disposeMesh(geometries.value.cube.object)
    disposeMesh(geometries.value.sphere.object)
    disposeMesh(geometries.value.torusKnot.object)

    materials.value = null
    geometries.value = {
      cube: { visible: true, object: null },
      sphere: { visible: true, object: null },
      torusKnot: { visible: true, object: null }
    }
  }

  watch(layoutMode, (newMode) => {
    applyLayout(newMode)
  })

  return {
    geometries,
    layoutMode,
    materials,
    visibleMeshes,
    createGeometries,
    applyLayout,
    toggleGeometry,
    setLayoutMode,
    getMeshByType,
    dispose
  }
}
