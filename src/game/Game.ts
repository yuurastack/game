import * as THREE from 'three'
import { GameState, GameStateId } from './GameState'
import { SaveManager } from './managers/SaveManager'
import { AudioManager } from './managers/AudioManager'
import { AdManager } from './managers/AdManager'
import { IAPManager } from './managers/IAPManager'
import { SkinManager } from './managers/SkinManager'
import { WardrobeSystem } from './managers/WardrobeSystem'
import { InputSystem } from './systems/InputSystem'
import { MenuScene } from './scenes/MenuScene'
import { GameScene } from './scenes/GameScene'
import { ResultScene } from './scenes/ResultScene'
import { CharacterScreen } from './ui/CharacterScreen'
import { HUD } from './ui/HUD'

export class Game {
  readonly renderer: THREE.WebGLRenderer
  readonly state: GameState
  readonly save: SaveManager
  readonly audio: AudioManager
  readonly ads: AdManager
  readonly iap: IAPManager
  readonly skins: SkinManager
  readonly wardrobe: WardrobeSystem
  readonly input: InputSystem

  private currentScene: MenuScene | GameScene | ResultScene | null = null
  private animFrameId = 0
  private clock = new THREE.Clock()

  constructor(
    private readonly container: HTMLDivElement,
    readonly uiRoot: HTMLDivElement,
  ) {
    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
    this.container.prepend(this.renderer.domElement)

    // Core systems
    this.state = new GameState()
    this.save = new SaveManager()
    this.audio = new AudioManager()
    this.ads = new AdManager()
    this.iap = new IAPManager()
    this.skins = new SkinManager(this.save)
    this.wardrobe = new WardrobeSystem(this.save)
    this.input = new InputSystem(this.renderer.domElement)

    window.addEventListener('resize', this.onResize.bind(this))
  }

  start(): void {
    this.save.load()
    this.ads.initialize()
    this.iap.initialize()

    this.state.onChange((prev, next) => this.onStateChange(prev, next))
    this.state.transition(GameStateId.MENU)

    this.loop()
  }

  private loop(): void {
    this.animFrameId = requestAnimationFrame(this.loop.bind(this))
    const delta = this.clock.getDelta()
    this.currentScene?.update(delta)
  }

  private onStateChange(_prev: GameStateId, next: GameStateId): void {
    this.currentScene?.dispose()
    this.currentScene = null

    // Clear UI
    this.uiRoot.innerHTML = ''

    switch (next) {
      case GameStateId.MENU:
        this.currentScene = new MenuScene(this)
        break
      case GameStateId.CHARACTER:
        new CharacterScreen(this)
        break
      case GameStateId.PLAYING:
        this.currentScene = new GameScene(this)
        new HUD(this)
        break
      case GameStateId.RESULT:
        this.currentScene = new ResultScene(this)
        break
    }
  }

  private onResize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    if (this.currentScene) {
      this.currentScene.onResize(window.innerWidth, window.innerHeight)
    }
  }

  destroy(): void {
    cancelAnimationFrame(this.animFrameId)
    this.currentScene?.dispose()
    this.input.dispose()
    this.renderer.dispose()
    window.removeEventListener('resize', this.onResize.bind(this))
  }
}
