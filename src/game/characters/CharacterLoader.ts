import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { applyToonShader } from '../shaders/ToonMaterial'

const loader = new GLTFLoader()
const cache = new Map<string, GLTF>()

/**
 * Loads a GLB/GLTF model with caching.
 * Automatically applies ToonMaterial to all meshes.
 */
export async function loadCharacterGLB(path: string): Promise<GLTF> {
  if (cache.has(path)) return cache.get(path)!

  return new Promise((resolve, reject) => {
    loader.load(
      path,
      gltf => {
        applyToonShader(gltf.scene, { bands: 3, outlineWidth: 0.018 })
        cache.set(path, gltf)
        resolve(gltf)
      },
      undefined,
      err => reject(new Error(`Failed to load GLB: ${path} — ${err}`)),
    )
  })
}

/**
 * Loads a clothing item GLB (wardrobe item).
 * Uses toon shader but preserves bone structure for skeleton attachment.
 */
export async function loadClothingGLB(path: string): Promise<GLTF> {
  if (cache.has(path)) return cache.get(path)!

  return new Promise((resolve, reject) => {
    loader.load(
      path,
      gltf => {
        applyToonShader(gltf.scene, { bands: 3, outlineWidth: 0.014 })
        cache.set(path, gltf)
        resolve(gltf)
      },
      undefined,
      err => reject(new Error(`Failed to load clothing GLB: ${path} — ${err}`)),
    )
  })
}

export function preloadAssets(paths: string[]): Promise<void[]> {
  return Promise.all(
    paths.map(p => loadCharacterGLB(p).then(() => undefined)),
  )
}

/**
 * Finds a bone by name inside an Object3D hierarchy.
 */
export function findBone(root: THREE.Object3D, boneName: string): THREE.Bone | null {
  let found: THREE.Bone | null = null
  root.traverse(child => {
    if (child instanceof THREE.Bone && child.name === boneName) {
      found = child
    }
  })
  return found
}
