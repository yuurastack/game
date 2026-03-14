import type { SaveManager } from './SaveManager'

export interface SkinPreset {
  id: string
  name: string
  characterId: string
  thumbnailPath: string
  priceGems: number
  isLimited?: boolean
  slots: Record<string, string>  // slot → item id (preset fills all slots)
}

export const SKIN_PRESETS: SkinPreset[] = [
  {
    id: 'hana_default',
    name: 'Street Style',
    characterId: 'hana',
    thumbnailPath: '/textures/ui/skin_hana_default.png',
    priceGems: 0,
    slots: {
      hair: 'hair_twin_tails',
      top: 'top_tshirt_white',
      bottom: 'bottom_skirt_plaid',
      shoes: 'shoes_sneakers_pink',
      accessory: 'acc_cat_ears_hoodie',
    },
  },
  {
    id: 'hana_summer',
    name: 'Summer Starlet',
    characterId: 'hana',
    thumbnailPath: '/textures/ui/skin_hana_summer.png',
    priceGems: 1200,
    isLimited: true,
    slots: {
      hair: 'hair_bob_summer',
      top: 'top_crop_summer',
      bottom: 'bottom_shorts_summer',
      shoes: 'shoes_sandals',
      accessory: 'acc_sunglasses',
    },
  },
  {
    id: 'hana_maid',
    name: 'Café Maid',
    characterId: 'hana',
    thumbnailPath: '/textures/ui/skin_hana_maid.png',
    priceGems: 800,
    slots: {
      hair: 'hair_twin_tails',
      top: 'top_maid_dress',
      bottom: 'bottom_maid_skirt',
      shoes: 'shoes_mary_jane',
      accessory: 'acc_maid_headband',
    },
  },
]

export class SkinManager {
  constructor(private readonly save: SaveManager) {}

  getPresetsForCharacter(charId: string): SkinPreset[] {
    return SKIN_PRESETS.filter(s => s.characterId === charId)
  }

  isUnlocked(skinId: string): boolean {
    return (
      SKIN_PRESETS.find(s => s.id === skinId)?.priceGems === 0 ||
      this.save.get('unlockedSkins').includes(skinId)
    )
  }

  unlock(skinId: string): boolean {
    const skin = SKIN_PRESETS.find(s => s.id === skinId)
    if (!skin || skin.priceGems === 0) return false
    if (!this.save.spendGems(skin.priceGems)) return false
    const current = this.save.get('unlockedSkins')
    this.save.set('unlockedSkins', [...current, skinId])
    return true
  }

  equipPreset(charId: string, skinId: string): boolean {
    const skin = SKIN_PRESETS.find(s => s.id === skinId)
    if (!skin || !this.isUnlocked(skinId)) return false

    // Apply all slots from the preset
    for (const [slot, itemId] of Object.entries(skin.slots)) {
      this.save.setWardrobeSlot(charId, slot, itemId)
    }

    this.save.set('equippedSkin', `${charId}:${skinId}`)
    return true
  }
}
