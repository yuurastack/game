import * as THREE from 'three'

export type ObstacleType = 'LOW' | 'HIGH' | 'FULL'

interface Obstacle {
  mesh: THREE.Mesh
  lane: number
  type: ObstacleType
  z: number
  active: boolean
}

const SPAWN_Z = -30
const DESPAWN_Z = 5
const OBSTACLE_COLORS: Record<ObstacleType, number> = {
  LOW: 0xff4466,
  HIGH: 0xff8844,
  FULL: 0xaa44ff,
}

export class ObstacleSystem {
  private obstacles: Obstacle[] = []
  private spawnTimer = 0
  private difficulty = 0

  constructor(private readonly scene: THREE.Scene) {}

  update(delta: number, speed: number, distance: number): void {
    this.difficulty = Math.min(distance / 1000, 1)

    // Spawn timer (increases spawn rate with difficulty)
    const spawnInterval = 1.5 - this.difficulty * 0.7
    this.spawnTimer += delta
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer = 0
      this.spawnObstacle(speed)
    }

    // Move obstacles
    for (const obs of this.obstacles) {
      if (!obs.active) continue
      obs.mesh.position.z += speed * delta

      if (obs.mesh.position.z > DESPAWN_Z) {
        this.scene.remove(obs.mesh)
        obs.active = false
      }
    }
  }

  private spawnObstacle(speed: number): void {
    const lane = Math.floor(Math.random() * 3)
    const type = this.randomType()

    // Reuse inactive obstacle or create new
    let obs = this.obstacles.find(o => !o.active)

    if (!obs) {
      const geo = new THREE.BoxGeometry(0.8, 1, 0.8)
      const mat = new THREE.MeshStandardMaterial({ color: OBSTACLE_COLORS[type] })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = true
      obs = { mesh, lane, type, z: SPAWN_Z, active: false }
      this.obstacles.push(obs)
      this.scene.add(obs.mesh)
    }

    obs.lane = lane
    obs.type = type
    obs.active = true

    const laneX = [-2, 0, 2][lane]
    const h = type === 'LOW' ? 0.5 : type === 'HIGH' ? 1.6 : 1.0
    const y = type === 'HIGH' ? 1.0 : 0

    obs.mesh.position.set(laneX, y + h / 2, SPAWN_Z)
    obs.mesh.scale.set(0.8, h, 0.8);
    (obs.mesh.material as THREE.MeshStandardMaterial).color.setHex(OBSTACLE_COLORS[type])

    // Warn the player (pre-spawn warning effect)
    obs.mesh.scale.y = 0
    const targetH = h
    let t = 0
    const grow = () => {
      t += 0.05
      obs!.mesh.scale.y = Math.min(t, 1) * targetH
      if (t < 1) requestAnimationFrame(grow)
    }
    grow()
  }

  private randomType(): ObstacleType {
    const r = Math.random()
    if (this.difficulty < 0.3) return r < 0.5 ? 'LOW' : 'HIGH'
    if (this.difficulty < 0.7) {
      if (r < 0.4) return 'LOW'
      if (r < 0.8) return 'HIGH'
      return 'FULL'
    }
    if (r < 0.3) return 'LOW'
    if (r < 0.6) return 'HIGH'
    return 'FULL'
  }

  /** Check collision against a bounding box. Returns colliding obstacle type or null. */
  checkCollision(playerBox: THREE.Box3): ObstacleType | null {
    for (const obs of this.obstacles) {
      if (!obs.active) continue
      const obsBox = new THREE.Box3().setFromObject(obs.mesh)
      if (playerBox.intersectsBox(obsBox)) {
        return obs.type
      }
    }
    return null
  }

  clear(): void {
    for (const obs of this.obstacles) {
      if (obs.active) {
        this.scene.remove(obs.mesh)
        obs.active = false
      }
    }
  }

  dispose(): void {
    this.clear()
    for (const obs of this.obstacles) {
      obs.mesh.geometry.dispose()
      ;(obs.mesh.material as THREE.Material).dispose()
    }
    this.obstacles = []
  }
}
