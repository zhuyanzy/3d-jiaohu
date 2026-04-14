import { ref, shallowRef, onUnmounted, type Ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { ThreeContext } from '@/types/three'

export function useThree(containerRef: Ref<HTMLDivElement | null>) {
  const context = shallowRef<ThreeContext | null>(null)
  const isInitialized = ref(false)

  const disposables: THREE.Object3D[] = []
  const textures: THREE.Texture[] = []
  const geometries: THREE.BufferGeometry[] = []
  const materials: THREE.Material[] = []

  const createGradientBackground = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas')
    canvas.width = 2
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createLinearGradient(0, 0, 0, 512)
    gradient.addColorStop(0, '#1a1a2e')
    gradient.addColorStop(0.5, '#16213e')
    gradient.addColorStop(1, '#0f3460')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 2, 512)
    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    textures.push(texture)
    return texture
  }

  const createLights = (scene: THREE.Scene): void => {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    scene.add(ambientLight)

    const warmLight = new THREE.PointLight(0xff6b35, 2, 50)
    warmLight.position.set(8, 8, 8)
    warmLight.castShadow = true
    warmLight.shadow.mapSize.width = 2048
    warmLight.shadow.mapSize.height = 2048
    scene.add(warmLight)

    const coolLight = new THREE.PointLight(0x4fc3f7, 2, 50)
    coolLight.position.set(-8, 5, -8)
    coolLight.castShadow = true
    scene.add(coolLight)

    const warmHelper = new THREE.PointLightHelper(warmLight, 0.3)
    const coolHelper = new THREE.PointLightHelper(coolLight, 0.3)
    scene.add(warmHelper)
    scene.add(coolHelper)
  }

  const initScene = (): ThreeContext | null => {
    if (!containerRef.value) return null

    const scene = new THREE.Scene()
    scene.background = createGradientBackground()

    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.value.clientWidth / containerRef.value.clientHeight,
      0.1,
      1000
    )
    camera.position.set(0, 3, 10)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true
    })
    renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    containerRef.value.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 5
    controls.maxDistance = 30
    controls.maxPolarAngle = Math.PI / 2 + 0.3

    createLights(scene)

    const composer = new EffectComposer(renderer)
    const renderPass = new RenderPass(scene, camera)
    composer.addPass(renderPass)

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(containerRef.value.clientWidth, containerRef.value.clientHeight),
      0.5,
      0.4,
      0.85
    )
    composer.addPass(bloomPass)

    const ctx: ThreeContext = {
      scene,
      camera,
      renderer,
      controls,
      composer,
      container: containerRef.value
    }

    context.value = ctx
    isInitialized.value = true

    return ctx
  }

  const handleResize = (): void => {
    if (!context.value || !containerRef.value) return

    const { camera, renderer, composer } = context.value
    const width = containerRef.value.clientWidth
    const height = containerRef.value.clientHeight

    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
    composer.setSize(width, height)
  }

  const registerDisposable = (object: THREE.Object3D): void => {
    disposables.push(object)
  }

  const registerGeometry = (geometry: THREE.BufferGeometry): void => {
    geometries.push(geometry)
  }

  const registerMaterial = (material: THREE.Material): void => {
    materials.push(material)
  }

  const registerTexture = (texture: THREE.Texture): void => {
    textures.push(texture)
  }

  const dispose = (): void => {
    geometries.forEach(geo => geo.dispose())
    materials.forEach(mat => mat.dispose())
    textures.forEach(tex => tex.dispose())

    disposables.forEach(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose())
        } else {
          obj.material?.dispose()
        }
      }
    })

    if (context.value) {
      context.value.controls.dispose()
      context.value.composer.dispose()
      context.value.renderer.dispose()
      context.value.renderer.domElement.remove()
    }

    context.value = null
    isInitialized.value = false
  }

  onUnmounted(() => {
    dispose()
  })

  return {
    context,
    isInitialized,
    initScene,
    handleResize,
    registerDisposable,
    registerGeometry,
    registerMaterial,
    registerTexture,
    dispose
  }
}
