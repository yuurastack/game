import type { Game } from '../Game'
import type { CharacterBase } from '../characters/CharacterBase'
import {
  WARDROBE_CATALOG,
  type ClothingSlot,
  type ClothingItem,
} from '../managers/WardrobeSystem'

const SLOT_ICONS: Record<ClothingSlot, string> = {
  hair: '💇',
  top: '👕',
  bottom: '👖',
  shoes: '👟',
  accessory: '💍',
}

const SLOT_LABELS: Record<ClothingSlot, string> = {
  hair: 'Hair',
  top: 'Tops',
  bottom: 'Bottoms',
  shoes: 'Shoes',
  accessory: 'Access',
}

const SLOT_ORDER: ClothingSlot[] = ['top', 'bottom', 'accessory', 'shoes', 'hair']

/**
 * EquipPanel — slot tabs on the left + scrollable item grid on the right.
 * Matches the EQUIP tab in the mockup.
 */
export class EquipPanel {
  private el: HTMLDivElement
  private activeSlot: ClothingSlot = 'top'
  private character: CharacterBase | null
  private selectedItem: ClothingItem | null = null

  constructor(
    private readonly parent: HTMLElement,
    private readonly game: Game,
    private readonly charId: string,
    character: CharacterBase | null,
  ) {
    this.character = character
    this.el = document.createElement('div')
    this.el.style.cssText = `
      position:absolute; right:0; top:80px; bottom:144px;
      width:280px; pointer-events:auto;
      display:flex; flex-direction:row;
    `
    this.buildSlotTabs()
    this.buildItemGrid('top')
    this.buildActionBar()
    parent.appendChild(this.el)
  }

  setCharacter(char: CharacterBase): void {
    this.character = char
  }

  private buildSlotTabs(): void {
    const tabs = document.createElement('div')
    tabs.id = 'equip-tabs'
    tabs.style.cssText = `
      width:64px; display:flex; flex-direction:column; gap:4px;
      background:rgba(10,0,30,0.85); backdrop-filter:blur(8px);
      border-radius:12px 0 0 12px; padding:8px 4px;
      overflow-y:auto; scrollbar-width:none;
    `

    for (const slot of SLOT_ORDER) {
      const btn = document.createElement('button')
      btn.dataset['slot'] = slot
      btn.style.cssText = `
        width:56px; height:64px; border:none; cursor:pointer; border-radius:10px;
        display:flex; flex-direction:column; align-items:center; justify-content:center;
        gap:3px; font-size:0.6rem; letter-spacing:1px; transition:all 0.15s;
        ${slot === this.activeSlot
          ? 'background:#8844ff; color:#fff; box-shadow:0 2px 8px rgba(136,68,255,0.5);'
          : 'background:rgba(255,255,255,0.06); color:#888;'}
      `
      btn.innerHTML = `<span style="font-size:1.4rem;">${SLOT_ICONS[slot]}</span>${SLOT_LABELS[slot]}`
      btn.addEventListener('click', () => this.switchSlot(slot))
      tabs.appendChild(btn)
    }

    this.el.appendChild(tabs)
  }

  private buildItemGrid(slot: ClothingSlot): void {
    const existing = this.el.querySelector('#equip-grid')
    existing?.remove()

    const grid = document.createElement('div')
    grid.id = 'equip-grid'
    grid.style.cssText = `
      flex:1; overflow-y:auto; overflow-x:hidden; scrollbar-width:none;
      background:rgba(10,0,30,0.75); backdrop-filter:blur(6px);
      border-radius:0 12px 12px 0; padding:8px; display:flex;
      flex-wrap:wrap; gap:6px; align-content:flex-start;
    `

    const items = WARDROBE_CATALOG.filter(i => i.slot === slot)
    const equippedId = this.game.save.getWardrobeSlot(this.charId, slot)

    for (const item of items) {
      grid.appendChild(this.buildItemThumb(item, equippedId))
    }

    this.el.appendChild(grid)
  }

  private buildItemThumb(item: ClothingItem, equippedId: string | null): HTMLButtonElement {
    const isUnlocked = this.game.wardrobe.isUnlocked(this.charId, item)
    const isEquipped = item.id === equippedId
    const isSelected = item.id === this.selectedItem?.id

    const btn = document.createElement('button')
    btn.dataset['itemId'] = item.id
    btn.style.cssText = `
      width:72px; height:72px; border-radius:12px; overflow:hidden; cursor:pointer;
      position:relative; background:rgba(0,0,0,0.5);
      border:2px solid ${isEquipped ? '#00ccff' : isSelected ? '#8844ff' : 'rgba(255,255,255,0.1)'};
      box-shadow:${isEquipped ? '0 0 10px rgba(0,200,255,0.4)' : 'none'};
      transition:all 0.15s; flex-shrink:0;
    `

    // Thumbnail
    const img = document.createElement('img')
    img.src = item.thumbnailPath
    img.alt = item.name
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;'
    img.onerror = () => {
      img.style.cssText += 'display:none;'
      btn.style.background = this.rarityBg(item.rarity)
    }
    btn.appendChild(img)

    // Rarity dot
    const dot = document.createElement('div')
    dot.style.cssText = `
      position:absolute; top:4px; left:4px; width:8px; height:8px;
      border-radius:50%; background:${this.rarityColor(item.rarity)};
    `
    btn.appendChild(dot)

    // NEW badge
    if (item.isNew) {
      const badge = document.createElement('div')
      badge.style.cssText = `
        position:absolute; top:2px; right:2px; background:#ff4444;
        font-size:0.5rem; font-weight:700; color:#fff; padding:1px 4px;
        border-radius:4px; letter-spacing:1px;
      `
      badge.textContent = 'NEW'
      btn.appendChild(badge)
    }

    // LIMITED badge
    if (item.isLimited) {
      const badge = document.createElement('div')
      badge.style.cssText = `
        position:absolute; bottom:0; left:0; right:0;
        background:rgba(255,100,0,0.8); font-size:0.45rem; font-weight:700;
        color:#fff; text-align:center; padding:1px; letter-spacing:1px;
      `
      badge.textContent = 'LIMITED'
      btn.appendChild(badge)
    }

    // Lock overlay
    if (!isUnlocked) {
      const lock = document.createElement('div')
      lock.style.cssText = `
        position:absolute; inset:0; background:rgba(0,0,0,0.6);
        display:flex; align-items:center; justify-content:center; font-size:1.1rem;
      `
      lock.textContent = '🔒'
      btn.appendChild(lock)
    }

    btn.addEventListener('click', () => this.selectItem(item))
    return btn
  }

  private selectItem(item: ClothingItem): void {
    this.selectedItem = item
    this.refreshGrid()
    this.updateActionBar(item)
  }

  private refreshGrid(): void {
    const equippedId = this.game.save.getWardrobeSlot(this.charId, this.activeSlot)
    this.el.querySelectorAll<HTMLButtonElement>('#equip-grid button').forEach(btn => {
      const id = btn.dataset['itemId']
      const isEquipped = id === equippedId
      const isSelected = id === this.selectedItem?.id
      btn.style.borderColor = isEquipped ? '#00ccff' : isSelected ? '#8844ff' : 'rgba(255,255,255,0.1)'
      btn.style.boxShadow = isEquipped ? '0 0 10px rgba(0,200,255,0.4)' : 'none'
    })
  }

  private switchSlot(slot: ClothingSlot): void {
    this.activeSlot = slot
    this.selectedItem = null

    // Update tab styles
    this.el.querySelectorAll<HTMLButtonElement>('#equip-tabs button').forEach(btn => {
      const isActive = btn.dataset['slot'] === slot
      btn.style.background = isActive ? '#8844ff' : 'rgba(255,255,255,0.06)'
      btn.style.color = isActive ? '#fff' : '#888'
      btn.style.boxShadow = isActive ? '0 2px 8px rgba(136,68,255,0.5)' : 'none'
    })

    this.buildItemGrid(slot)
    this.resetActionBar()
  }

  private buildActionBar(): void {
    const bar = document.createElement('div')
    bar.id = 'equip-action-bar'
    bar.style.cssText = `
      position:absolute; bottom:72px; left:0; right:0;
      background:rgba(10,0,30,0.92); backdrop-filter:blur(6px);
      padding:14px 20px; pointer-events:auto;
      border-top:1px solid rgba(255,255,255,0.08);
    `
    bar.innerHTML = `
      <button id="equip-btn" style="
        width:100%; background:linear-gradient(135deg,#4488ff,#8844ff);
        border:none; color:#fff; font-size:1.1rem; font-weight:700;
        padding:14px; border-radius:14px; cursor:pointer; margin-bottom:8px;
        opacity:0.4; pointer-events:none;
      ">Equip</button>
      <div style="color:#888; font-size:0.85rem;" id="equip-desc">
        Select an item above
      </div>
    `
    this.parent.appendChild(bar)

    bar.querySelector('#equip-btn')!.addEventListener('click', () => {
      if (!this.selectedItem) return
      void this.equipSelected()
    })
  }

  private updateActionBar(item: ClothingItem): void {
    const bar = this.parent.querySelector('#equip-action-bar')
    if (!bar) return
    const btn = bar.querySelector('#equip-btn') as HTMLButtonElement
    const desc = bar.querySelector('#equip-desc') as HTMLElement
    const isUnlocked = this.game.wardrobe.isUnlocked(this.charId, item)

    btn.style.opacity = '1'
    btn.style.pointerEvents = 'auto'
    btn.textContent = isUnlocked ? 'Equip' : `Unlock — ${item.priceGems > 0 ? item.priceGems + ' 💎' : item.priceCoin + ' 🪙'}`
    desc.innerHTML = `<span style="color:#fff;font-weight:600;">${item.name}</span>
      <span style="color:#aaa;"> (${SLOT_LABELS[item.slot]}) — ${isUnlocked ? 'Select to equip.' : 'Locked.'}</span>`
  }

  private resetActionBar(): void {
    const bar = this.parent.querySelector('#equip-action-bar')
    if (!bar) return
    const btn = bar.querySelector('#equip-btn') as HTMLButtonElement
    const desc = bar.querySelector('#equip-desc') as HTMLElement
    btn.style.opacity = '0.4'
    btn.style.pointerEvents = 'none'
    btn.textContent = 'Equip'
    desc.textContent = 'Select an item above'
  }

  private async equipSelected(): Promise<void> {
    if (!this.selectedItem) return
    const item = this.selectedItem

    const isUnlocked = this.game.wardrobe.isUnlocked(this.charId, item)
    if (!isUnlocked) {
      if (!this.game.wardrobe.unlock(this.charId, item)) {
        alert(`Not enough resources to unlock ${item.name}!`)
        return
      }
    }

    if (this.character) {
      await this.game.wardrobe.equipItem(this.character, item)
    } else {
      this.game.save.setWardrobeSlot(this.charId, item.slot, item.id)
    }

    this.refreshGrid()
    this.updateActionBar(item)
  }

  private rarityColor(rarity: string): string {
    switch (rarity) {
      case 'legendary': return '#ffd700'
      case 'rare': return '#8844ff'
      default: return '#aaaaaa'
    }
  }

  private rarityBg(rarity: string): string {
    switch (rarity) {
      case 'legendary': return 'linear-gradient(135deg, #332200, #443300)'
      case 'rare': return 'linear-gradient(135deg, #1a0033, #2a0055)'
      default: return 'rgba(30,30,40,0.8)'
    }
  }

  destroy(): void {
    this.el.remove()
    this.parent.querySelector('#equip-action-bar')?.remove()
  }
}
