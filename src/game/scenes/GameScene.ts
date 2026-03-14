import * as THREE from 'three'
import { BaseScene } from './BaseScene'
import type { Game } from '../Game'
import { GameStateId } from '../GameState'
import { CHARACTERS } from '../characters/roster'
import { loadCharacterGLB } from '../characters/CharacterLoader'
import { CharacterBase } from '../characters/CharacterBase'
import { RunnerSystem } from '../systems/RunnerSystem'
import { ObstacleSystem } from '../systems/ObstacleSystem'
import { CoinSystem } from '../systems/CoinSystem'
import { PassiveEffect } from '../characters/CharacterBase'

const FLOOR_TILES = 6
const TILE_LENGTH = 20

export class GameScene extends BaseScene {
  private character: CharacterBase | null = null
  private runner: RunnerSystem | null = null
  private obstacles: ObstacleSystem | null = null
  private coins: CoinSystem | null = null

  private floor: THREE.Mesh[] = []
  private score = 0
  private coinsCollected = 0
  private isDead = false
  private shieldActive = false
  private speedBoostTimer = 0

  private onScoreUpdate?: (score: number, coins: number) => void

  constructor(game: Game) {
    super(game)
    this.setupScene()
    this.loadCharacter()
  }

  onScore(cb: (score: number, coins: number) => void): void {
    this.onScoreUpdate = cb
  }

  private setupScene(): void {
    this.scene.background = new THREE.Color(0x1a0030)
    this.scene.fog = new THREE.Fog(0x1a0030, 30, 60)

    // Lighting
    this.scene.add(new THREE.AmbientLight(0x9966ff, 0.4))
    const dir = new THREE.DirectionalLight(0xfff0dd, 1.5)
    dir.position.set(3, 8, -2)
    dir.castShadow = true
    this.scene.add(dir)

    // Neon rim light
    const rim = new THREE.DirectionalLight(0xff44aa, 0.6)
    rim.position.set(-3, 2, 5)
    this.scene.add(rim)

    // Floor tiles (infinite runner trick — reuse tiles)
    const floorGeo = new THREE.PlaneGeometry(8, TILE_LENGTH)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x220040,
      roughness: 0.8,
    })
    for (let i = 0; i < FLOOR_TILES; i++) {
      const tile = new THREE.Mesh(floorGeo, floorMat)
      tile.rotation.x = -Math.PI / 2
      tile.position.z = -i * TILE_LENGTH + TILE_LENGTH / 2
      tile.receiveShadow = true
      this.floor.push(tile)
      this.scene.add(tile)
    }

    // Lane dividers (subtle neon lines)
    for (const laneX of [-1, 1]) {
      const lGeo = new THREE.PlaneGeometry(0.04, 200)
      const lMat = new THREE.MeshBasicMaterial({ color: 0x6644aa, transparent: true, opacity: 0.4 })
      const line = new THREE.Mesh(lGeo, lMat)
      line.rotation.x = -Math.PI / 2
      line.position.set(laneX, 0.01, -80)
      this.scene.add(line)
    }

    // Camera (behind character)
    this.camera.position.set(0, 3, 6)
    this.camera.lookAt(0, 1, -2)

    this.obstacles = new ObstacleSystem(this.scene)
    this.coins = new CoinSystem(this.scene)
  }

  private async loadCharacter(): Promise<void> {
    const saved = this.game.save.get('equippedCharacter')
    const def = CHARACTERS.find(c => c.id === saved) ?? CHARACTERS[0]

    try {
      const gltf = await loadCharacterGLB(def.modelPath)
      this.character = new CharacterBase(def, gltf)
      this.scene.add(this.character.root)

      await this.game.wardrobe.restoreEquipped(this.character)

      this.runner = new RunnerSystem(this.character, this.game.input)

      // Passive: Yuki shield
      if (def.passiveEffect === PassiveEffect.SHIELD) {
        this.shieldActive = true
      }
      // Passive: Sakura speed boost
      if (def.passiveEffect === PassiveEffect.SPEED_BOOST) {
        this.speedBoostTimer = 5
      }
    } catch {
      console.error('Failed to load character, using box placeholder')
      // Fallback placeholder controlled by RunnerSystem-like logic
    }
  }

  update(delta: number): void {
    if (!this.runner || this.isDead) {
      this.render()
      return
    }

    const state = this.runner.state

    // Speed boost for Sakura
    const speedMultiplier = this.speedBoostTimer > 0 ? 2 : 1
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - delta)

    this.runner.update(delta * speedMultiplier)

    // Obstacle + coin update
    this.obstacles!.update(delta, state.speed * speedMultiplier, state.distance)
    this.coins!.update(delta, state.speed * speedMultiplier)

    // Collision with obstacles
    const playerBox = this.runner.getBoundingBox()
    const hit = this.obstacles!.checkCollision(playerBox)
    if (hit) {
      if (this.shieldActive) {
        this.shieldActive = false
        // Visual feedback: flash shield
      } else {
        this.die()
        return
      }
    }

    // Coin collection
    const newCoins = this.coins!.checkCollection(playerBox)
    this.coinsCollected += newCoins
    this.score = state.score

    this.onScoreUpdate?.(this.score, this.coinsCollected)

    // Scroll floor tiles
    const totalZ = state.distance % (TILE_LENGTH * FLOOR_TILES)
    for (let i = 0; i < this.floor.length; i++) {
      const tile = this.floor[i]
      tile.position.z = -i * TILE_LENGTH + totalZ + TILE_LENGTH / 2
      if (tile.position.z > TILE_LENGTH) {
        tile.position.z -= TILE_LENGTH * FLOOR_TILES
      }
    }

    this.render()
  }

  private die(): void {
    this.isDead = true
    this.runner?.die()

    setTimeout(() => {
      this.game.save.set('highScore',
        Math.max(this.score, this.game.save.get('highScore')),
      )
      this.game.save.addCoins(this.coinsCollected)
      this.game.save.set('totalRuns',
        this.game.save.get('totalRuns') + 1,
      )
      this.game.state.transition(GameStateId.RESULT)
    }, 1800)
  }

  revive(): void {
    this.isDead = false
    this.runner?.revive()
    this.obstacles?.clear()
  }

  getScore(): number { return this.score }
  getCoins(): number { return this.coinsCollected }

  override dispose(): void {
    this.runner?.dispose()
    this.obstacles?.dispose()
    this.coins?.dispose()
    this.character?.dispose()
    super.dispose()
  }
}
