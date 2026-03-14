import * as THREE from 'three'
import { BaseScene } from './BaseScene'
import type { Game } from '../Game'
import { GameStateId } from '../GameState'
import { CHARACTERS } from '../characters/roster'
import { loadCharacterGLB } from '../characters/CharacterLoader'
import { CharacterBase } from '../characters/CharacterBase'

export class MenuScene extends BaseScene {
  private previewChar: CharacterBase | null = null
  private rotY = 0
  private menuEl: HTMLDivElement | null = null

  constructor(game: Game) {
    super(game)
    this.setupScene()
    this.buildUI()
    this.loadPreviewCharacter()
  }

  private setupScene(): void {
    this.scene.background = new THREE.Color(0x0d0020)
    this.scene.fog = new THREE.Fog(0x0d0020, 20, 50)

    // Ambient + directional light
    this.scene.add(new THREE.AmbientLight(0x8866ff, 0.5))
    const dir = new THREE.DirectionalLight(0xffeedd, 1.2)
    dir.position.set(3, 5, 3)
    this.scene.add(dir)

    // Neon floor glow
    const neon = new THREE.PointLight(0xff44aa, 2, 8)
    neon.position.set(0, 0.5, 0)
    this.scene.add(neon)

    // Camera
    this.camera.position.set(0, 1.5, 4)
    this.camera.lookAt(0, 1, 0)
  }

  private async loadPreviewCharacter(): Promise<void> {
    const saved = this.game.save.get('equippedCharacter')
    const def = CHARACTERS.find(c => c.id === saved) ?? CHARACTERS[0]

    try {
      const gltf = await loadCharacterGLB(def.modelPath)
      this.previewChar = new CharacterBase(def, gltf)
      this.previewChar.root.position.set(0, 0, 0)
      this.scene.add(this.previewChar.root)

      // Restore equipped wardrobe
      await this.game.wardrobe.restoreEquipped(this.previewChar)
    } catch {
      // Show fallback placeholder if model not found
      const geo = new THREE.CapsuleGeometry(0.4, 1.2, 4, 8)
      const mat = new THREE.MeshStandardMaterial({ color: 0xff88cc })
      const placeholder = new THREE.Mesh(geo, mat)
      placeholder.position.set(0, 0.8, 0)
      this.scene.add(placeholder)
    }
  }

  private buildUI(): void {
    const el = document.createElement('div')
    el.style.cssText = `
      position:absolute; inset:0; display:flex; flex-direction:column;
      align-items:center; justify-content:flex-end; padding-bottom:60px;
      background: linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.8) 100%);
    `
    el.innerHTML = `
      <h1 style="font-size:3rem; font-weight:900; color:#fff; text-shadow:0 0 20px #ff44aa; letter-spacing:4px; margin-bottom:8px;">
        STELLA RUSH
      </h1>
      <p style="color:#cc88ff; margin-bottom:32px; font-size:0.9rem; letter-spacing:2px;">RUN. COLLECT. SHINE.</p>
      <button id="btn-play" style="
        background: linear-gradient(135deg, #ff44aa, #8844ff);
        border:none; color:#fff; font-size:1.4rem; font-weight:700;
        padding:18px 60px; border-radius:50px; cursor:pointer;
        box-shadow:0 4px 24px rgba(255,68,170,0.5); margin-bottom:16px;
        letter-spacing:2px;
      ">▶ PLAY</button>
      <button id="btn-char" style="
        background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.3);
        color:#fff; font-size:1rem; padding:12px 32px; border-radius:50px; cursor:pointer;
        backdrop-filter:blur(4px);
      ">👗 Characters</button>
    `
    this.game.uiRoot.appendChild(el)
    this.menuEl = el

    el.querySelector('#btn-play')!.addEventListener('click', () => {
      this.game.state.transition(GameStateId.PLAYING)
    })
    el.querySelector('#btn-char')!.addEventListener('click', () => {
      this.game.state.transition(GameStateId.CHARACTER)
    })
  }

  update(delta: number): void {
    // Slow rotation of preview character
    this.rotY += delta * 0.4
    if (this.previewChar) {
      this.previewChar.root.rotation.y = this.rotY
      this.previewChar.update(delta)
    }
    this.render()
  }

  override dispose(): void {
    this.menuEl?.remove()
    this.previewChar?.dispose()
    super.dispose()
  }
}
