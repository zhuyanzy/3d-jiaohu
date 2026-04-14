import { ref, onUnmounted, shallowRef, type Ref, type ShallowRef } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

export interface UseThreeOptions {
  enableBloom?: boolean
  bloomStrength?: number
  bloomRadius?: number
  bloomThreshold?: number
}

export interface UseThreeReturn {
  containerRef: Ref<HTMLDivElement | null>
  scene: ShallowRef<THREE.Scene | null>
  camera: ShallowRef<THREE.PerspectiveCamera | null>
  renderer: ShallowRef<THREE.WebGLRenderer | null>
  controls: ShallowRef<OrbitControls | null>
  composer: ShallowRef<EffectComposer | null>
  raycaster: ShallowRef<THREE.Raycaster | null>
  mouse: ShallowRef<THREE.Vector2 | null>
  isInitialized: Ref<boolean>
  init: () => void
  dispose: () => void
  createGradientBackground: () => THREE.CanvasTexture
  handleResize: () => void
}

export function useThree(options: UseThreeOptions = {}): UseThreeReturn {
  const {
    enableBloom = true,
    bloomStrength = 0.5,
    bloomRadius = 0.4,
    bloomThreshold = 0.85
  } = options

  const containerRef = ref<HTMLDivElement | null>(null)
  const scene = shallowRef<THREE.Scene | null>(null)
  const camera = shallowRef<THREE.PerspectiveCamera | null>(null)
  const renderer = shallowRef<THREE.WebGLRenderer | null>(null)
  const controls = shallowRef<OrbitControls | null>(null)
  const composer = shallowRef<EffectComposer | null>(null)
  const raycaster = shallowRef<THREE.Raycaster | null>(null)
  const mouse = shallowRef<THREE.Vector2 | null>(null)
  const isInitialized = ref(false)

  let resizeHandler: (() => void) | null = null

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
    return texture
  }

  const setupLighting = (sceneInstance: THREE.Scene): void => {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    sceneInstance.add(ambientLight)

    const warmLight = new THREE.PointLight(0xff6b35, 2, 50)
    warmLight.position.set(8, 8, 8)
    warmLight.castShadow = true
    warmLight.shadow.mapSize.width = 2048
    warmLight.shadow.mapSize.height = 2048
    sceneInstance.add(warmLight)

    const coolLight = new THREE.PointLight(0x4fc3f7, 2, 50)
    coolLight.position.set(-8, 5, -8)
    coolLight.castShadow = true
    sceneInstance.add(coolLight)

    const warmHelper = new THREE.PointLightHelper(warmLight, 0.3)
    const coolHelper = new THREE.PointLightHelper(coolLight, 0.3)
    sceneInstance.add(warmHelper)
    sceneInstance.add(coolHelper)
  }

  const initRenderer = (container: HTMLDivElement): THREE.WebGLRenderer => {
    const webglRenderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true
    })
    webglRenderer.setSize(container.clientWidth, container.clientHeight)
    webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    webglRenderer.shadowMap.enabled = true
    webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap
    webglRenderer.toneMapping = THREE.ACESFilmicToneMapping
    webglRenderer.toneMappingExposure = 1.2
    container.appendChild(webglRenderer.domElement)
    return webglRenderer
  }

  const initCamera = (container: HTMLDivElement): THREE.PerspectiveCamera => {
    const perspectiveCamera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    )
    perspectiveCamera.position.set(0, 3, 10)
    return perspectiveCamera
  }

  const initControls = (
    cameraInstance: THREE.PerspectiveCamera,
    domElement: HTMLElement
  ): OrbitControls => {
    const orbitControls = new OrbitControls(cameraInstance, domElement)
    orbitControls.enableDamping = true
    orbitControls.dampingFactor = 0.05
    orbitControls.minDistance = 5
    orbitControls.maxDistance = 30
    orbitControls.maxPolarAngle = Math.PI / 2 + 0.3
    return orbitControls
  }

  const initPostProcessing = (
    rendererInstance: THREE.WebGLRenderer,
    sceneInstance: THREE.Scene,
    cameraInstance: THREE.PerspectiveCamera,
    container: HTMLDivElement
  ): EffectComposer => {
    const effectComposer = new EffectComposer(rendererInstance)
    const renderPass = new RenderPass(sceneInstance, cameraInstance)
    effectComposer.addPass(renderPass)

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      bloomStrength,
      bloomRadius,
      bloomThreshold
    )
    effectComposer.addPass(bloomPass)

    return effectComposer
  }

  const handleResize = (): void => {
    const container = containerRef.value
    const cameraInstance = camera.value
    const rendererInstance = renderer.value
    const composerInstance = composer.value

    if (!container || !cameraInstance || !rendererInstance) return

    const width = container.clientWidth
    const height = container.clientHeight

    cameraInstance.aspect = width / height
    cameraInstance.updateProjectionMatrix()
    rendererInstance.setSize(width, height)

    if (composerInstance) {
      composerInstance.setSize(width, height)
    }
  }

  const init = (): void => {
    if (!containerRef.value || isInitialized.value) return

    const container = containerRef.value

    const sceneInstance = new THREE.Scene()
    sceneInstance.background = createGradientBackground()
    scene.value = sceneInstance

    const cameraInstance = initCamera(container)
    camera.value = cameraInstance

    const rendererInstance = initRenderer(container)
    renderer.value = rendererInstance

    const controlsInstance = initControls(cameraInstance, rendererInstance.domElement)
    controls.value = controlsInstance

    setupLighting(sceneInstance)

    if (enableBloom) {
      const composerInstance = initPostProcessing(
        rendererInstance,
        sceneInstance,
        cameraInstance,
        container
      )
      composer.value = composerInstance
    }

    raycaster.value = new THREE.Raycaster()
    mouse.value = new THREE.Vector2()

    resizeHandler = handleResize
    window.addEventListener('resize', resizeHandler)

    isInitialized.value = true
  }

  const dispose = (): void => {
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler)
      resizeHandler = null
    }

    const rendererInstance = renderer.value
    if (rendererInstance) {
      rendererInstance.dispose()
      const canvas = rendererInstance.domElement
      if (canvas.parentElement) {
        canvas.parentElement.removeChild(canvas)
      }
    }

    const sceneInstance = scene.value
    if (sceneInstance) {
      sceneInstance.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) {
            object.geometry.dispose()
          }
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach((material) => material.dispose())
            } else {
              object.material.dispose()
            }
          }
        }
      })
    }

    controls.value?.dispose()

    scene.value = null
    camera.value = null
    renderer.value = null
    controls.value = null
    composer.value = null
    raycaster.value = null
    mouse.value = null
    isInitialized.value = false
  }

  onUnmounted(() => {
    dispose()
  })

  return {
    containerRef,
    scene,
    camera,
    renderer,
    controls,
    composer,
    raycaster,
    mouse,
    isInitialized,
    init,
    dispose,
    createGradientBackground,
    handleResize
  }
}
