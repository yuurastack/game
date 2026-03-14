import type { CharacterDefinition } from '../CharacterBase'
import { PassiveEffect } from '../CharacterBase'

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'hana',
    name: 'Hana',
    modelPath: '/models/characters/hana.glb',
    thumbnailPath: '/textures/ui/char_hana.png',
    rarity: 'common',
    ability: 'Double Jump — Salta dos veces en el aire',
    unlockCost: 0,
    passiveEffect: PassiveEffect.DOUBLE_JUMP,
  },
  {
    id: 'yuki',
    name: 'Yuki',
    modelPath: '/models/characters/yuki.glb',
    thumbnailPath: '/textures/ui/char_yuki.png',
    rarity: 'rare',
    ability: 'Shield — Absorbe un obstáculo sin morir',
    unlockCost: 400,
    passiveEffect: PassiveEffect.SHIELD,
  },
  {
    id: 'sakura',
    name: 'Sakura',
    modelPath: '/models/characters/sakura.glb',
    thumbnailPath: '/textures/ui/char_sakura.png',
    rarity: 'legendary',
    ability: 'Speed Burst — Duplica velocidad por 5 segundos',
    unlockCost: 1200,
    passiveEffect: PassiveEffect.SPEED_BOOST,
  },
]

export { PassiveEffect } from '../CharacterBase'
