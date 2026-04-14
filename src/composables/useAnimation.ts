import { ref, onUnmounted, type ShallowRef } from 'vue'
import * as THREE from 'three'
import type { ThreeContext, GeometriesState } from '@/types/three'

export function useAnimation(
  context: ShallowRef<ThreeContext | null>,
  geometries: GeometriesState,
  group: THREE.Group
) {
  const animationSpeed = ref(1)
  const animationId = ref<number>(0)

  let particleSystem: THREE.Points | null = null
  let starField: THREE.Points | null = null
  let groundMirror: THREE.Mesh | null = null
  let gridHelper: THREE.GridHelper | null = null

  const disposables: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = []

  const createParticleRing = (scene: THREE.Scene): void => {
    const particleCount = 200
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2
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

    particleSystem = new THREE.Points(geometry, material)
    scene.add(particleSystem)
    disposables.push({ geometry, material })
  }

  const createStarField = (scene: THREE.Scene): void => {
    const starCount = 1000
    const positions = new Float32Array(starCount * 3)

    for (let i = 0; i < starCount; i++) {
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

    starField = new THREE.Points(geometry, material)
    scene.add(starField)
    disposables.push({ geometry, material })
  }

  const createGroundReflection = (scene: THREE.Scene): void => {
    const geometry = new THREE.PlaneGeometry(50, 50)
    const material = new THREE.MeshStandardMaterial({
      color: 0x111122,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.5
    })

    groundMirror = new THREE.Mesh(geometry, material)
    groundMirror.rotation.x = -Math.PI / 2
    groundMirror.position.y = -3
    groundMirror.receiveShadow = true
    scene.add(groundMirror)

    gridHelper = new THREE.GridHelper(30, 30, 0x444466, 0x222244)
    gridHelper.position.y = -2.99
    scene.add(gridHelper)

    disposables.push({ geometry, material })
  }

  const initEffects = (): void => {
    if (!context.value) return
    const scene = context.value.scene

    createParticleRing(scene)
    createStarField(scene)
    createGroundReflection(scene)
  }

  const updateAnimation = (): void => {
    if (!context.value) return

    const speed = animationSpeed.value

    if (geometries.cube.object && geometries.cube.visible) {
      geometries.cube.object.rotation.x += 0.005 * speed
      geometries.cube.object.rotation.y += 0.01 * speed
    }

    if (geometries.sphere.object && geometries.sphere.visible) {
      geometries.sphere.object.rotation.y += 0.008 * speed
    }

    if (geometries.torusKnot.object && geometries.torusKnot.visible) {
      geometries.torusKnot.object.rotation.x += 0.003 * speed
      geometries.torusKnot.object.rotation.y += 0.012 * speed
    }

    if (particleSystem) {
      particleSystem.rotation.y += 0.001 * speed
      particleSystem.rotation.x += 0.0005 * speed
    }

    if (starField) {
      starField.rotation.y += 0.0001 * speed
    }

    group.rotation.y += 0.002 * speed
  }

  const startAnimation = (): void => {
    const animate = () => {
      animationId.value = requestAnimationFrame(animate)

      if (!context.value) return

      updateAnimation()
      context.value.controls.update()
      context.value.composer.render()
    }

    animate()
  }

  const stopAnimation = (): void => {
    if (animationId.value) {
      cancelAnimationFrame(animationId.value)
      animationId.value = 0
    }
  }

  const setAnimationSpeed = (speed: number): void => {
    animationSpeed.value = speed
  }

  const dispose = (): void => {
    stopAnimation()

    disposables.forEach(({ geometry, material }) => {
      geometry.dispose()
      material.dispose()
    })
    disposables.length = 0

    if (context.value) {
      if (particleSystem) {
        context.value.scene.remove(particleSystem)
        particleSystem = null
      }
      if (starField) {
        context.value.scene.remove(starField)
        starField = null
      }
      if (groundMirror) {
        context.value.scene.remove(groundMirror)
        groundMirror = null
      }
      if (gridHelper) {
        context.value.scene.remove(gridHelper)
        gridHelper = null
      }
    }
  }

  onUnmounted(() => {
    dispose()
  })

  return {
    animationSpeed,
    initEffects,
    startAnimation,
    stopAnimation,
    setAnimationSpeed,
    dispose
  }
}
