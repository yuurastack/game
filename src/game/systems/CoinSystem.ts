import * as THREE from 'three'

interface Coin {
  mesh: THREE.Mesh
  lane: number
  active: boolean
}

export class CoinSystem {
  private coins: Coin[] = []
  private spawnTimer = 0
  private collected = 0

  constructor(private readonly scene: THREE.Scene) {}

  update(delta: number, speed: number): number {
    this.spawnTimer += delta
    if (this.spawnTimer >= 0.8) {
      this.spawnTimer = 0
      if (Math.random() > 0.3) this.spawnCoin()
    }

    let coinsThisFrame = 0
    for (const coin of this.coins) {
      if (!coin.active) continue
      coin.mesh.position.z += speed * delta
      coin.mesh.rotation.y += delta * 3

      if (coin.mesh.position.z > 5) {
        this.scene.remove(coin.mesh)
        coin.active = false
      }
    }
    return coinsThisFrame
  }

  private spawnCoin(): void {
    const lane = Math.floor(Math.random() * 3)
    let coin = this.coins.find(c => !c.active)

    if (!coin) {
      const geo = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12)
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.2 })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = true
      coin = { mesh, lane, active: false }
      this.coins.push(coin)
      this.scene.add(coin.mesh)
    }

    coin.lane = lane
    coin.active = true
    const laneX = [-2, 0, 2][lane]
    coin.mesh.position.set(laneX, 0.8, -25 - Math.random() * 10)
  }

  checkCollection(playerBox: THREE.Box3): number {
    let count = 0
    for (const coin of this.coins) {
      if (!coin.active) continue
      const coinBox = new THREE.Box3().setFromObject(coin.mesh)
      if (playerBox.intersectsBox(coinBox)) {
        this.scene.remove(coin.mesh)
        coin.active = false
        count++
        this.collected++
      }
    }
    return count
  }

  get totalCollected(): number {
    return this.collected
  }

  dispose(): void {
    for (const coin of this.coins) {
      if (coin.active) this.scene.remove(coin.mesh)
      coin.mesh.geometry.dispose()
      ;(coin.mesh.material as THREE.Material).dispose()
    }
    this.coins = []
  }
}
