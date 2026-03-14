import * as THREE from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

export interface CharacterDefinition {
  id: string
  name: string
  modelPath: string           // e.g. '/models/characters/hana.glb'
  thumbnailPath: string
  rarity: 'common' | 'rare' | 'legendary'
  ability: string             // description shown in UI
  unlockCost: number          // gems to unlock (0 = starter)
  passiveEffect: PassiveEffect
}

export const enum PassiveEffect {
  DOUBLE_JUMP = 'DOUBLE_JUMP',
  SHIELD = 'SHIELD',
  SPEED_BOOST = 'SPEED_BOOST',
}

export class CharacterBase {
  readonly def: CharacterDefinition
  readonly root: THREE.Group
  readonly mixer: THREE.AnimationMixer
  private animations: Map<string, THREE.AnimationAction> = new Map()
  private currentAction: THREE.AnimationAction | null = null

  constructor(def: CharacterDefinition, gltf: GLTF) {
    this.def = def
    this.root = gltf.scene.clone()
    this.mixer = new THREE.AnimationMixer(this.root)

    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip)
      this.animations.set(clip.name.toLowerCase(), action)
    }

    // Play idle by default
    this.play('idle')
  }

  play(name: string, crossFadeDuration = 0.25): void {
    const next = this.animations.get(name)
    if (!next || next === this.currentAction) return

    if (this.currentAction) {
      next.reset().setEffectiveWeight(1).play()
      this.currentAction.crossFadeTo(next, crossFadeDuration, true)
    } else {
      next.play()
    }
    this.currentAction = next
  }

  update(delta: number): void {
    this.mixer.update(delta)
  }

  setPosition(x: number, y: number, z: number): void {
    this.root.position.set(x, y, z)
  }

  get position(): THREE.Vector3 {
    return this.root.position
  }

  dispose(): void {
    this.mixer.stopAllAction()
    this.root.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose())
        } else {
          child.material.dispose()
        }
      }
    })
  }
}
