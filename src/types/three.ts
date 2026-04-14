import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'

export interface ThreeContext {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  controls: OrbitControls
  composer: EffectComposer
  container: HTMLDivElement
}

export interface GeometryConfig {
  visible: boolean
  object: THREE.Mesh | null
}

export interface GeometriesState {
  cube: GeometryConfig
  sphere: GeometryConfig
  torusKnot: GeometryConfig
}

export type GeometryType = keyof GeometriesState

export type LayoutMode = 'symmetric' | 'linear' | 'random'

export interface SceneConfig {
  animationSpeed: number
  layoutMode: LayoutMode
}

export interface DisposableObject {
  geometry?: THREE.BufferGeometry
  material?: THREE.Material | THREE.Material[]
  texture?: THREE.Texture
}

export interface AnimationCallbacks {
  beforeRender?: () => void
  afterRender?: () => void
}
