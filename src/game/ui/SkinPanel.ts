import type { Game } from '../Game'
import type { SkinPreset } from '../managers/SkinManager'

/**
 * SkinPanel — right-side vertical list of circular skin thumbnails.
 * Matches the SKIN tab in the mockup.
 */
export class SkinPanel {
  private el: HTMLDivElement
  private selectedId: string

  constructor(
    private readonly parent: HTMLElement,
    private readonly game: Game,
    private readonly charId: string,
    private readonly onEquip: () => Promise<void>,
  ) {
    this.selectedId = game.save.get('equippedSkin').split(':')[1] ?? ''
    this.el = document.createElement('div')
    this.el.style.cssText = `
      position:absolute; right:0; top:80px; bottom:80px;
      width:90px; overflow-y:auto; overflow-x:hidden;
      background:rgba(10,0,30,0.75); border-radius:16px 0 0 16px;
      backdrop-filter:blur(8px); padding:12px 8px;
      display:flex; flex-direction:column; gap:10px;
      pointer-events:auto;
      scrollbar-width:none;
    `

    const presets = game.skins.getPresetsForCharacter(charId)
    for (const preset of presets) {
      this.el.appendChild(this.buildThumb(preset))
    }

    parent.appendChild(this.el)

    // Bottom action bar
    this.buildActionBar(presets)
  }

  private buildThumb(preset: SkinPreset): HTMLButtonElement {
    const btn = document.createElement('button')
    const isUnlocked = this.game.skins.isUnlocked(preset.id)
    const isActive = preset.id === this.selectedId

    btn.dataset['skinId'] = preset.id
    btn.style.cssText = `
      width:68px; height:68px; border-radius:50%; overflow:hidden; cursor:pointer;
      border:3px solid ${isActive ? '#00ccff' : 'rgba(255,255,255,0.15)'};
      background:rgba(0,0,0,0.4); position:relative; flex-shrink:0;
      box-shadow:${isActive ? '0 0 12px rgba(0,200,255,0.6)' : 'none'};
      transition:border-color 0.2s, box-shadow 0.2s;
    `

    // Thumbnail image
    const img = document.createElement('img')
    img.src = preset.thumbnailPath
    img.alt = preset.name
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;'
    img.onerror = () => { img.style.background = '#330044' }
    btn.appendChild(img)

    // Lock overlay
    if (!isUnlocked) {
      const lock = document.createElement('div')
      lock.style.cssText = `
        position:absolute;inset:0;background:rgba(0,0,0,0.6);
        display:flex;align-items:center;justify-content:center;font-size:1.2rem;
      `
      lock.textContent = '🔒'
      btn.appendChild(lock)
    }

    // Limited badge
    if (preset.isLimited) {
      const badge = document.createElement('div')
      badge.style.cssText = `
        position:absolute;bottom:0;left:0;right:0;background:rgba(255,100,0,0.8);
        font-size:0.5rem;font-weight:700;color:#fff;text-align:center;padding:1px;
        letter-spacing:1px;
      `
      badge.textContent = 'LIMITED'
      btn.appendChild(badge)
    }

    btn.addEventListener('click', () => this.selectSkin(preset))

    return btn
  }

  private selectSkin(preset: SkinPreset): void {
    this.selectedId = preset.id
    this.refreshHighlight()

    // Update action bar
    const actionBar = this.parent.querySelector('#skin-action-bar')
    if (actionBar) {
      const nameEl = actionBar.querySelector('#skin-name') as HTMLElement
      const descEl = actionBar.querySelector('#skin-desc') as HTMLElement
      const equipBtn = actionBar.querySelector('#skin-equip-btn') as HTMLButtonElement
      nameEl.textContent = preset.name
      descEl.textContent = this.game.skins.isUnlocked(preset.id)
        ? 'Tap to equip this skin'
        : `🔒 ${preset.priceGems} 💎 to unlock`
      equipBtn.textContent = this.game.skins.isUnlocked(preset.id)
        ? 'Equip Skin'
        : `Unlock — ${preset.priceGems} 💎`
    }
  }

  private refreshHighlight(): void {
    this.el.querySelectorAll('button').forEach(btn => {
      const isActive = btn.dataset['skinId'] === this.selectedId
      btn.style.borderColor = isActive ? '#00ccff' : 'rgba(255,255,255,0.15)'
      btn.style.boxShadow = isActive ? '0 0 12px rgba(0,200,255,0.6)' : 'none'
    })
  }

  private buildActionBar(presets: SkinPreset[]): void {
    const first = presets[0]
    const bar = document.createElement('div')
    bar.id = 'skin-action-bar'
    bar.style.cssText = `
      position:absolute; bottom:72px; left:0; right:96px;
      background:rgba(10,0,30,0.88); backdrop-filter:blur(6px);
      padding:14px 20px; pointer-events:auto;
      border-top:1px solid rgba(255,255,255,0.08);
    `
    bar.innerHTML = `
      <button id="skin-equip-btn" style="
        width:100%; background:linear-gradient(135deg,#4488ff,#8844ff);
        border:none; color:#fff; font-size:1.1rem; font-weight:700;
        padding:14px; border-radius:14px; cursor:pointer; margin-bottom:10px;
      ">Equip Skin</button>
      <div>
        <span id="skin-name" style="color:#fff;font-weight:700;font-size:1rem;">
          ${first?.name ?? ''}
        </span>
        <span style="color:#888;font-size:0.8rem;margin-left:8px;" id="skin-desc">
          Current Skin selected
        </span>
      </div>
    `
    this.parent.appendChild(bar)

    bar.querySelector('#skin-equip-btn')!.addEventListener('click', () => {
      const preset = presets.find(p => p.id === this.selectedId)
      if (!preset) return

      if (this.game.skins.isUnlocked(preset.id)) {
        this.game.skins.equipPreset(this.charId, preset.id)
        void this.onEquip()
      } else {
        if (this.game.skins.unlock(preset.id)) {
          this.game.skins.equipPreset(this.charId, preset.id)
          void this.onEquip()
          this.refreshHighlight()
        } else {
          alert(`Not enough gems! You need ${preset.priceGems} 💎`)
        }
      }
    })
  }

  destroy(): void {
    this.el.remove()
    this.parent.querySelector('#skin-action-bar')?.remove()
  }
}
