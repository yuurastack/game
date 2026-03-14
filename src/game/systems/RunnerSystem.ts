import * as THREE from 'three'
import type { CharacterBase } from '../characters/CharacterBase'
import type { InputSystem } from './InputSystem'
import { PassiveEffect } from '../characters/CharacterBase'

const LANE_X = [-2, 0, 2]
const JUMP_HEIGHT = 2.2
const JUMP_DURATION = 0.55
const SLIDE_DURATION = 0.4
const BASE_SPEED = 8
const SPEED_RAMP = 0.3   // units/s increase per second

export interface RunnerState {
  lane: number          // 0=left, 1=center, 2=right
  isJumping: boolean
  isSliding: boolean
  isAlive: boolean
  speed: number
  distance: number
  score: number
  doubleJumpAvailable: boolean
}

export class RunnerSystem {
  readonly state: RunnerState

  private jumpTimer = 0
  private slideTimer = 0
  private jumpVelocity = 0
  private laneTarget: number
  private removeSwipe: (() => void) | null = null
  private hasDoubleJump: boolean

  constructor(
    private readonly character: CharacterBase,
    private readonly input: InputSystem,
  ) {
    this.hasDoubleJump = character.def.passiveEffect === PassiveEffect.DOUBLE_JUMP
    this.state = {
      lane: 1,
      isJumping: false,
      isSliding: false,
      isAlive: true,
      speed: BASE_SPEED,
      distance: 0,
      score: 0,
      doubleJumpAvailable: this.hasDoubleJump,
    }
    this.laneTarget = 1

    this.removeSwipe = this.input.onSwipe(dir => {
      switch (dir) {
        case 'LEFT': this.changeLane(-1); break
        case 'RIGHT': this.changeLane(1); break
        case 'UP': this.jump(); break
        case 'DOWN': this.slide(); break
      }
    })

    character.play('run')
    character.root.position.set(LANE_X[1], 0, 0)
  }

  private changeLane(delta: number): void {
    const next = Math.max(0, Math.min(2, this.laneTarget + delta))
    if (next !== this.laneTarget) {
      this.laneTarget = next
    }
  }

  private jump(): void {
    if (!this.state.isAlive) return

    if (!this.state.isJumping) {
      this.state.isJumping = true
      this.state.doubleJumpAvailable = this.hasDoubleJump
      this.jumpTimer = 0
      this.jumpVelocity = (4 * JUMP_HEIGHT) / JUMP_DURATION
      this.character.play('jump')
    } else if (this.state.doubleJumpAvailable) {
      // Double jump (Hana's passive)
      this.state.doubleJumpAvailable = false
      this.jumpTimer = 0
      this.jumpVelocity = (4 * JUMP_HEIGHT) / JUMP_DURATION * 0.8
    }
  }

  private slide(): void {
    if (!this.state.isAlive || this.state.isJumping) return
    if (!this.state.isSliding) {
      this.state.isSliding = true
      this.slideTimer = 0
      this.character.play('slide')
    }
  }

  die(): void {
    if (!this.state.isAlive) return
    this.state.isAlive = false
    this.character.play('death')
  }

  revive(): void {
    this.state.isAlive = true
    this.state.isJumping = false
    this.state.isSliding = false
    this.character.root.position.y = 0
    this.character.play('run')
  }

  update(delta: number): void {
    if (!this.state.isAlive) return

    // Speed ramp
    this.state.speed = BASE_SPEED + this.state.distance * SPEED_RAMP * 0.01

    // Distance + score
    this.state.distance += this.state.speed * delta
    this.state.score = Math.floor(this.state.distance)

    // Lane transition (smooth)
    const targetX = LANE_X[this.laneTarget]
    const pos = this.character.root.position
    pos.x += (targetX - pos.x) * Math.min(1, delta * 12)

    // Jump physics
    if (this.state.isJumping) {
      this.jumpTimer += delta
      this.jumpVelocity -= 9.8 * 2 * delta
      pos.y += this.jumpVelocity * delta

      if (pos.y <= 0) {
        pos.y = 0
        this.state.isJumping = false
        this.jumpVelocity = 0
        this.character.play('run')
      }
    }

    // Slide timer
    if (this.state.isSliding) {
      this.slideTimer += delta
      if (this.slideTimer >= SLIDE_DURATION) {
        this.state.isSliding = false
        this.character.play('run')
      }
    }

    this.character.update(delta)
  }

  /** Returns AABB for collision detection */
  getBoundingBox(): THREE.Box3 {
    const h = this.state.isSliding ? 0.6 : 1.6
    const pos = this.character.root.position
    return new THREE.Box3(
      new THREE.Vector3(pos.x - 0.4, pos.y, pos.z - 0.4),
      new THREE.Vector3(pos.x + 0.4, pos.y + h, pos.z + 0.4),
    )
  }

  dispose(): void {
    this.removeSwipe?.()
  }
}
