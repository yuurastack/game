import * as THREE from 'three'
import type { Game } from '../Game'

export abstract class BaseScene {
  protected readonly scene: THREE.Scene
  protected readonly camera: THREE.PerspectiveCamera

  constructor(protected readonly game: Game) {
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      500,
    )
  }

  abstract update(delta: number): void

  onResize(w: number, h: number): void {
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.game.renderer.setSize(w, h)
  }

  protected render(): void {
    this.game.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.scene.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose())
        } else {
          child.material.dispose()
        }
      }
    })
    this.scene.clear()
  }
}
