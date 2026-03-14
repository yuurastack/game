import * as THREE from 'three'
import { loadClothingGLB, findBone } from '../characters/CharacterLoader'
import { applyToonShader } from '../shaders/ToonMaterial'
import type { CharacterBase } from '../characters/CharacterBase'
import type { SaveManager } from './SaveManager'

export type ClothingSlot = 'hair' | 'top' | 'bottom' | 'shoes' | 'accessory'

export interface ClothingItem {
  id: string
  slot: ClothingSlot
  name: string
  modelPath: string
  thumbnailPath: string
  rarity: 'common' | 'rare' | 'legendary'
  priceGems: number
  priceCoin?: number
  attachBone: string       // Bone name in the base rig
  isNew?: boolean
  isLimited?: boolean
}

// Bone mapping for the shared rig skeleton
export const SLOT_BONES: Record<ClothingSlot, string> = {
  hair: 'Bip_Head',
  top: 'Bip_Spine2',
  bottom: 'Bip_Pelvis',
  shoes: 'Bip_L_Foot',   // also attach to Bip_R_Foot
  accessory: 'Bip_Spine2',
}

export const WARDROBE_CATALOG: ClothingItem[] = [
  // Hair
  { id: 'hair_twin_tails', slot: 'hair', name: 'Twin Tails', modelPath: '/models/wardrobe/hair/twin_tails.glb', thumbnailPath: '/textures/wardrobe/hair_twin_tails.png', rarity: 'common', priceGems: 0, priceCoin: 100, attachBone: 'Bip_Head' },
  { id: 'hair_bob_summer', slot: 'hair', name: 'Summer Bob', modelPath: '/models/wardrobe/hair/bob_summer.glb', thumbnailPath: '/textures/wardrobe/hair_bob_summer.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Head', isNew: true },
  { id: 'hair_ahoge', slot: 'hair', name: 'Ahoge', modelPath: '/models/wardrobe/hair/ahoge.glb', thumbnailPath: '/textures/wardrobe/hair_ahoge.png', rarity: 'legendary', priceGems: 1200, attachBone: 'Bip_Head' },

  // Tops
  { id: 'top_tshirt_white', slot: 'top', name: 'Cute Tee', modelPath: '/models/wardrobe/tops/tshirt_white.glb', thumbnailPath: '/textures/wardrobe/top_tshirt_white.png', rarity: 'common', priceGems: 0, priceCoin: 100, attachBone: 'Bip_Spine2' },
  { id: 'top_hoodie_star', slot: 'top', name: 'Cute Star Hoodie', modelPath: '/models/wardrobe/tops/hoodie_star.glb', thumbnailPath: '/textures/wardrobe/top_hoodie_star.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Spine2', isNew: true },
  { id: 'top_maid_dress', slot: 'top', name: 'Maid Dress', modelPath: '/models/wardrobe/tops/maid_dress.glb', thumbnailPath: '/textures/wardrobe/top_maid_dress.png', rarity: 'legendary', priceGems: 1200, attachBone: 'Bip_Spine2' },
  { id: 'top_crop_summer', slot: 'top', name: 'Summer Crop', modelPath: '/models/wardrobe/tops/crop_summer.glb', thumbnailPath: '/textures/wardrobe/top_crop_summer.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Spine2', isLimited: true },

  // Bottoms
  { id: 'bottom_skirt_plaid', slot: 'bottom', name: 'Plaid Skirt', modelPath: '/models/wardrobe/bottoms/skirt_plaid.glb', thumbnailPath: '/textures/wardrobe/bottom_skirt_plaid.png', rarity: 'common', priceGems: 0, priceCoin: 100, attachBone: 'Bip_Pelvis' },
  { id: 'bottom_shorts_summer', slot: 'bottom', name: 'Summer Shorts', modelPath: '/models/wardrobe/bottoms/shorts_summer.glb', thumbnailPath: '/textures/wardrobe/bottom_shorts_summer.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Pelvis', isLimited: true },
  { id: 'bottom_maid_skirt', slot: 'bottom', name: 'Maid Skirt', modelPath: '/models/wardrobe/bottoms/maid_skirt.glb', thumbnailPath: '/textures/wardrobe/bottom_maid_skirt.png', rarity: 'legendary', priceGems: 1200, attachBone: 'Bip_Pelvis' },

  // Shoes
  { id: 'shoes_sneakers_pink', slot: 'shoes', name: 'Pink Sneakers', modelPath: '/models/wardrobe/shoes/sneakers_pink.glb', thumbnailPath: '/textures/wardrobe/shoes_sneakers_pink.png', rarity: 'common', priceGems: 0, priceCoin: 100, attachBone: 'Bip_L_Foot' },
  { id: 'shoes_thigh_boots', slot: 'shoes', name: 'Thigh Boots', modelPath: '/models/wardrobe/shoes/thigh_boots.glb', thumbnailPath: '/textures/wardrobe/shoes_thigh_boots.png', rarity: 'legendary', priceGems: 1200, attachBone: 'Bip_L_Foot' },
  { id: 'shoes_mary_jane', slot: 'shoes', name: 'Mary Jane', modelPath: '/models/wardrobe/shoes/mary_jane.glb', thumbnailPath: '/textures/wardrobe/shoes_mary_jane.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_L_Foot' },
  { id: 'shoes_sandals', slot: 'shoes', name: 'Summer Sandals', modelPath: '/models/wardrobe/shoes/sandals.glb', thumbnailPath: '/textures/wardrobe/shoes_sandals.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_L_Foot', isLimited: true },

  // Accessories
  { id: 'acc_cat_ears_hoodie', slot: 'accessory', name: 'Cat Ear Hood', modelPath: '/models/wardrobe/accessories/cat_ears_hoodie.glb', thumbnailPath: '/textures/wardrobe/acc_cat_ears.png', rarity: 'common', priceGems: 0, priceCoin: 100, attachBone: 'Bip_Head' },
  { id: 'acc_heart_bag', slot: 'accessory', name: 'Heart Bag', modelPath: '/models/wardrobe/accessories/heart_bag.glb', thumbnailPath: '/textures/wardrobe/acc_heart_bag.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Spine2', isNew: true },
  { id: 'acc_sunglasses', slot: 'accessory', name: 'Sunglasses', modelPath: '/models/wardrobe/accessories/sunglasses.glb', thumbnailPath: '/textures/wardrobe/acc_sunglasses.png', rarity: 'rare', priceGems: 400, attachBone: 'Bip_Head', isLimited: true },
  { id: 'acc_maid_headband', slot: 'accessory', name: 'Maid Headband', modelPath: '/models/wardrobe/accessories/maid_headband.glb', thumbnailPath: '/textures/wardrobe/acc_maid_headband.png', rarity: 'legendary', priceGems: 1200, attachBone: 'Bip_Head' },
]

export class WardrobeSystem {
  // Maps charId+slot → currently attached Object3D on the character
  private attachedMeshes = new Map<string, THREE.Object3D>()

  constructor(private readonly save: SaveManager) {}

  getItemsBySlot(slot: ClothingSlot): ClothingItem[] {
    return WARDROBE_CATALOG.filter(i => i.slot === slot)
  }

  isUnlocked(charId: string, item: ClothingItem): boolean {
    if (item.priceGems === 0) return true
    const key = `${charId}_${item.id}`
    return this.save.get('unlockedSkins').includes(key)
  }

  unlock(charId: string, item: ClothingItem): boolean {
    if (item.priceCoin && this.save.get('coins') >= item.priceCoin) {
      const coins = this.save.get('coins') - item.priceCoin
      this.save.set('coins', coins)
    } else if (!this.save.spendGems(item.priceGems)) {
      return false
    }
    const current = this.save.get('unlockedSkins')
    this.save.set('unlockedSkins', [...current, `${charId}_${item.id}`])
    return true
  }

  getEquippedItem(charId: string, slot: ClothingSlot): ClothingItem | null {
    const itemId = this.save.getWardrobeSlot(charId, slot)
    return WARDROBE_CATALOG.find(i => i.id === itemId) ?? null
  }

  /**
   * Attaches a clothing GLB to the correct bone on the character skeleton.
   * Detaches any previously equipped item in that slot.
   */
  async equipItem(character: CharacterBase, item: ClothingItem): Promise<void> {
    const key = `${character.def.id}_${item.slot}`

    // Remove existing item in this slot
    const existing = this.attachedMeshes.get(key)
    if (existing) {
      existing.parent?.remove(existing)
      this.attachedMeshes.delete(key)
    }

    // Find target bone
    const bone = findBone(character.root, item.attachBone)
    if (!bone) {
      console.warn(`[Wardrobe] Bone not found: ${item.attachBone}`)
      return
    }

    // Load and attach
    const gltf = await loadClothingGLB(item.modelPath)
    const mesh = gltf.scene.clone()
    applyToonShader(mesh, { outlineWidth: 0.012 })
    bone.add(mesh)
    this.attachedMeshes.set(key, mesh)

    // Special case: shoes attach to both feet
    if (item.slot === 'shoes') {
      const rightBone = findBone(character.root, 'Bip_R_Foot')
      if (rightBone) {
        const meshR = gltf.scene.clone()
        applyToonShader(meshR, { outlineWidth: 0.012 })
        meshR.scale.x = -1  // Mirror for right foot
        rightBone.add(meshR)
        this.attachedMeshes.set(`${key}_r`, meshR)
      }
    }

    // Persist
    this.save.setWardrobeSlot(character.def.id, item.slot, item.id)
  }

  unequipSlot(character: CharacterBase, slot: ClothingSlot): void {
    const key = `${character.def.id}_${slot}`
    const mesh = this.attachedMeshes.get(key)
    if (mesh) {
      mesh.parent?.remove(mesh)
      this.attachedMeshes.delete(key)
    }
    this.save.setWardrobeSlot(character.def.id, slot, '')
  }

  /**
   * Restore saved outfit on a character (called when loading a character scene)
   */
  async restoreEquipped(character: CharacterBase): Promise<void> {
    const slots: ClothingSlot[] = ['hair', 'top', 'bottom', 'shoes', 'accessory']
    await Promise.all(
      slots.map(async slot => {
        const item = this.getEquippedItem(character.def.id, slot)
        if (item) await this.equipItem(character, item)
      }),
    )
  }
}
