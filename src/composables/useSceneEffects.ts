import { shallowRef, type ShallowRef } from 'vue'
import * as THREE from 'three'

export interface UseSceneEffectsOptions {
  scene: ShallowRef<THREE.Scene | null>
}

export interface UseSceneEffectsReturn {
  particleSystem: ShallowRef<THREE.Points | null>
  starField: ShallowRef<THREE.Points | null>
  groundMirror: ShallowRef<THREE.Mesh | null>
  createParticleRing: () => void
  createStarField: () => void
  createGroundReflection: () => void
  dispose: () => void
}

const PARTICLE_COUNT = 200
const STAR_COUNT = 1000

export function useSceneEffects(options: UseSceneEffectsOptions): UseSceneEffectsReturn {
  const { scene } = options

  const particleSystem = shallowRef<THREE.Points | null>(null)
  const starField = shallowRef<THREE.Points | null>(null)
  const groundMirror = shallowRef<THREE.Mesh | null>(null)

  const createParticleRing = (): void => {
    const sceneInstance = scene.value
    if (!sceneInstance) return

    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const colors = new Float32Array(PARTICLE_COUNT * 3)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2
      const radius = 4 + Math.random() * 2
      const height = (Math.random() - 0.5) * 3

      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = height
      positions[i * 3 + 2] = Math.sin(angle) * radius

      const color = new THREE.Color()
      color.setHSL(Math.random(), 0.8, 0.6)
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const material = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    })

    const particles = new THREE.Points(geometry, material)
    particleSystem.value = particles
    sceneInstance.add(particles)
  }

  const createStarField = (): void => {
    const sceneInstance = scene.value
    if (!sceneInstance) return

    const positions = new Float32Array(STAR_COUNT * 3)

    for (let i = 0; i < STAR_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200
      positions[i * 3 + 1] = Math.random() * 100
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: 0.6
    })

    const stars = new THREE.Points(geometry, material)
    starField.value = stars
    sceneInstance.add(stars)
  }

  const createGroundReflection = (): void => {
    const sceneInstance = scene.value
    if (!sceneInstance) return

    const geometry = new THREE.PlaneGeometry(50, 50)
    const material = new THREE.MeshStandardMaterial({
      color: 0x111122,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.5
    })

    const ground = new THREE.Mesh(geometry, material)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -3
    ground.receiveShadow = true
    groundMirror.value = ground
    sceneInstance.add(ground)

    const gridHelper = new THREE.GridHelper(30, 30, 0x444466, 0x222244)
    gridHelper.position.y = -2.99
    sceneInstance.add(gridHelper)
  }

  const dispose = (): void => {
    const sceneInstance = scene.value

    const disposePoints = (points: THREE.Points | null) => {
      if (!points) return
      if (points.geometry) {
        points.geometry.dispose()
      }
      if (points.material) {
        if (Array.isArray(points.material)) {
          points.material.forEach((mat) => mat.dispose())
        } else {
          points.material.dispose()
        }
      }
      if (sceneInstance) {
        sceneInstance.remove(points)
      }
    }

    const disposeMesh = (mesh: THREE.Mesh | null) => {
      if (!mesh) return
      if (mesh.geometry) {
        mesh.geometry.dispose()
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => mat.dispose())
        } else {
          mesh.material.dispose()
        }
      }
      if (sceneInstance) {
        sceneInstance.remove(mesh)
      }
    }

    disposePoints(particleSystem.value)
    disposePoints(starField.value)
    disposeMesh(groundMirror.value)

    particleSystem.value = null
    starField.value = null
    groundMirror.value = null
  }

  return {
    particleSystem,
    starField,
    groundMirror,
    createParticleRing,
    createStarField,
    createGroundReflection,
    dispose
  }
}
