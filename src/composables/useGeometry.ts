import { reactive } from 'vue'
import * as THREE from 'three'
import type { ThreeContext, GeometriesState, GeometryType, LayoutMode } from '@/types/three'

export function useGeometry() {
  const geometries = reactive<GeometriesState>({
    cube: { visible: true, object: null },
    sphere: { visible: true, object: null },
    torusKnot: { visible: true, object: null }
  })

  const group = new THREE.Group()
  const disposables: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = []

  const createCube = (): THREE.Mesh => {
    const geometry = new THREE.BoxGeometry(1.8, 1.8, 1.8)
    const material = new THREE.MeshStandardMaterial({
      color: 0xff8c00,
      metalness: 0.9,
      roughness: 0.15,
      envMapIntensity: 1.5
    })
    const cube = new THREE.Mesh(geometry, material)
    cube.castShadow = true
    cube.receiveShadow = true
    cube.name = 'cube'
    disposables.push({ geometry, material })
    return cube
  }

  const createSphere = (): THREE.Mesh => {
    const geometry = new THREE.SphereGeometry(1.2, 64, 64)
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x2196f3,
      metalness: 0.1,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.5
    })
    const sphere = new THREE.Mesh(geometry, material)
    sphere.castShadow = true
    sphere.receiveShadow = true
    sphere.name = 'sphere'
    disposables.push({ geometry, material })
    return sphere
  }

  const createTorusKnot = (): THREE.Mesh => {
    const geometry = new THREE.TorusKnotGeometry(0.9, 0.3, 128, 32)
    const material = new THREE.MeshStandardMaterial({
      color: 0x9c27b0,
      metalness: 0.8,
      roughness: 0.2,
      envMapIntensity: 1.5
    })
    const torusKnot = new THREE.Mesh(geometry, material)
    torusKnot.castShadow = true
    torusKnot.receiveShadow = true
    torusKnot.name = 'torusKnot'
    disposables.push({ geometry, material })
    return torusKnot
  }

  const initGeometries = (context: ThreeContext): void => {
    const cube = createCube()
    const sphere = createSphere()
    const torusKnot = createTorusKnot()

    geometries.cube.object = cube
    geometries.sphere.object = sphere
    geometries.torusKnot.object = torusKnot

    group.add(cube)
    group.add(sphere)
    group.add(torusKnot)

    context.scene.add(group)
    applyLayout('symmetric')
  }

  const applyLayout = (mode: LayoutMode): void => {
    const cube = geometries.cube.object
    const sphere = geometries.sphere.object
    const torusKnot = geometries.torusKnot.object

    if (!cube || !sphere || !torusKnot) return

    cube.rotation.set(0, 0, 0)
    sphere.rotation.set(0, 0, 0)
    torusKnot.rotation.set(0, 0, 0)

    switch (mode) {
      case 'symmetric':
        cube.position.set(-3, 0, 0)
        sphere.position.set(0, 0, 0)
        torusKnot.position.set(3, 0, 0)
        break
      case 'linear':
        cube.position.set(-4, 0, 0)
        sphere.position.set(0, 0, 0)
        torusKnot.position.set(4, 0, 0)
        break
      case 'random':
        cube.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        )
        sphere.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        )
        torusKnot.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        )
        break
    }
  }

  const toggleGeometry = (type: GeometryType): void => {
    const geo = geometries[type]
    if (geo.object) {
      geo.visible = !geo.visible
      geo.object.visible = geo.visible
    }
  }

  const getGroup = (): THREE.Group => group

  const getMeshes = (): THREE.Mesh[] => {
    return [
      geometries.cube.object,
      geometries.sphere.object,
      geometries.torusKnot.object
    ].filter((mesh): mesh is THREE.Mesh => mesh !== null)
  }

  const dispose = (): void => {
    disposables.forEach(({ geometry, material }) => {
      geometry.dispose()
      material.dispose()
    })
    disposables.length = 0

    group.clear()
  }

  return {
    geometries,
    group,
    initGeometries,
    applyLayout,
    toggleGeometry,
    getGroup,
    getMeshes,
    dispose
  }
}
