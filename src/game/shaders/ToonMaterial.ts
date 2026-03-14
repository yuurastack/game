import * as THREE from 'three'
import toonVert from './toon.vert.glsl'
import toonFrag from './toon.frag.glsl'
import outlineVert from './outline.vert.glsl'
import outlineFrag from './outline.frag.glsl'

export interface ToonMaterialOptions {
  color?: THREE.ColorRepresentation
  texture?: THREE.Texture
  bands?: number
  ambient?: number
  outlineWidth?: number
  outlineColor?: THREE.ColorRepresentation
  specularSize?: number
  rimStrength?: number
  rimColor?: THREE.ColorRepresentation
}

/**
 * Creates a cell-shaded ShaderMaterial for Three.js.
 * Returns both the toon material and its corresponding outline material.
 */
export function createToonMaterial(opts: ToonMaterialOptions = {}): {
  toon: THREE.ShaderMaterial
  outline: THREE.ShaderMaterial
} {
  const color = new THREE.Color(opts.color ?? 0xffffff)
  const outlineColor = new THREE.Color(opts.outlineColor ?? 0x111111)
  const rimColor = new THREE.Color(opts.rimColor ?? 0x6699ff)

  const toon = new THREE.ShaderMaterial({
    vertexShader: toonVert,
    fragmentShader: toonFrag,
    uniforms: {
      uAlbedo: { value: opts.texture ?? null },
      uColor: { value: color },
      uUseTexture: { value: opts.texture != null },
      uBands: { value: opts.bands ?? 3.0 },
      uAmbient: { value: opts.ambient ?? 0.3 },
      uLightDir: { value: new THREE.Vector3(1, 2, 1).normalize() },
      uLightColor: { value: new THREE.Color(1, 0.95, 0.9) },
      uSpecularSize: { value: opts.specularSize ?? 0.4 },
      uRimStrength: { value: opts.rimStrength ?? 0.25 },
      uRimColor: { value: rimColor },
    },
    side: THREE.FrontSide,
  })

  const outline = new THREE.ShaderMaterial({
    vertexShader: outlineVert,
    fragmentShader: outlineFrag,
    uniforms: {
      uOutlineWidth: { value: opts.outlineWidth ?? 0.018 },
      uOutlineColor: { value: outlineColor },
    },
    side: THREE.BackSide,
  })

  return { toon, outline }
}

/**
 * Applies ToonMaterial recursively to all Mesh children of a Group/Object3D.
 * Adds a back-face outline mesh sibling for each mesh.
 */
export function applyToonShader(
  root: THREE.Object3D,
  opts: ToonMaterialOptions = {},
): void {
  const meshes: THREE.Mesh[] = []

  root.traverse(child => {
    if (child instanceof THREE.Mesh) {
      meshes.push(child)
    }
  })

  for (const mesh of meshes) {
    const tex = (mesh.material as THREE.MeshStandardMaterial)?.map ?? undefined
    const { toon, outline } = createToonMaterial({ ...opts, texture: tex })
    mesh.material = toon
    mesh.castShadow = true

    // Create outline mesh as sibling (BackSide cull trick)
    const outlineMesh = new THREE.Mesh(mesh.geometry, outline)
    outlineMesh.name = `${mesh.name}_outline`
    outlineMesh.scale.setScalar(1.0) // slight scale not needed with normal expand
    mesh.parent?.add(outlineMesh)
  }
}
