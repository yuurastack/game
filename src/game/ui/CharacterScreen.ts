import * as THREE from 'three'
import type { Game } from '../Game'
import { GameStateId } from '../GameState'
import { CHARACTERS } from '../characters/roster'
import { loadCharacterGLB } from '../characters/CharacterLoader'
import { CharacterBase } from '../characters/CharacterBase'
import { SkinPanel } from './SkinPanel'
import { EquipPanel } from './EquipPanel'

type Tab = 'SKIN' | 'EQUIP'

export class CharacterScreen {
  private el: HTMLDivElement
  private canvas3d: HTMLCanvasElement
  private renderer3d: THREE.WebGLRenderer
  private scene3d: THREE.Scene
  private camera3d: THREE.PerspectiveCamera
  private character: CharacterBase | null = null
  private rotY = 0
  private raf = 0
  private activeTab: Tab = 'SKIN'
  private skinPanel: SkinPanel | null = null
  private equipPanel: EquipPanel | null = null
  private currentCharId: string

  constructor(private readonly game: Game) {
    this.currentCharId = game.save.get('equippedCharacter')

    // Dedicated canvas for 3D preview (behind the main game canvas)
    this.canvas3d = document.createElement('canvas')
    this.canvas3d.style.cssText = 'position:absolute;inset:0;z-index:0;'
    this.renderer3d = new THREE.WebGLRenderer({ canvas: this.canvas3d, antialias: true, alpha: true })
    this.renderer3d.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer3d.setSize(window.innerWidth, window.innerHeight)
    this.scene3d = new THREE.Scene()
    this.camera3d = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100)
    this.camera3d.position.set(0, 1.5, 4)
    this.camera3d.lookAt(0, 1, 0)

    this.setupLights()
    game.uiRoot.appendChild(this.canvas3d)

    this.el = document.createElement('div')
    this.el.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none;'
    game.uiRoot.appendChild(this.el)

    this.buildChrome()
    this.setTab('SKIN')
    this.loadCharacter()
    this.startRenderLoop()
  }

  private setupLights(): void {
    this.scene3d.add(new THREE.AmbientLight(0x8866ff, 0.6))
    const dir = new THREE.DirectionalLight(0xffeedd, 1.2)
    dir.position.set(3, 5, 3)
    this.scene3d.add(dir)
    const neon = new THREE.PointLight(0xff44aa, 1.5, 10)
    neon.position.set(-2, 2, 2)
    this.scene3d.add(neon)
  }

  private buildChrome(): void {
    // Top bar
    const topBar = document.createElement('div')
    topBar.style.cssText = `
      position:absolute; top:0; left:0; right:0; padding:14px 20px;
      display:flex; align-items:center; justify-content:space-between;
      background:linear-gradient(to bottom, rgba(10,0,30,0.9), transparent);
      pointer-events:auto;
    `
    topBar.innerHTML = `
      <button id="cs-back" style="background:none;border:none;color:#fff;font-size:1.5rem;cursor:pointer;">‹</button>
      <div style="display:flex;gap:0;border:1px solid rgba(255,255,255,0.2);border-radius:20px;overflow:hidden;">
        <button id="tab-skin" style="
          padding:8px 24px;border:none;font-size:0.9rem;font-weight:600;cursor:pointer;
          transition:all 0.2s;letter-spacing:1px;
        ">SKIN</button>
        <button id="tab-equip" style="
          padding:8px 24px;border:none;font-size:0.9rem;font-weight:600;cursor:pointer;
          transition:all 0.2s;letter-spacing:1px;
        ">EQUIP</button>
      </div>
      <div style="color:#fff;font-size:0.8rem;text-align:right;">
        <div>💎 <span id="cs-gems">${this.game.save.get('gems')}</span></div>
        <div style="color:#ffd700;">🪙 <span id="cs-coins">${this.game.save.get('coins')}</span></div>
      </div>
    `
    this.el.appendChild(topBar)

    // Character name badge
    const charDef = CHARACTERS.find(c => c.id === this.currentCharId)
    const badge = document.createElement('div')
    badge.id = 'cs-badge'
    badge.style.cssText = `
      position:absolute; top:72px; left:20px;
      font-size:2rem; font-weight:900; color:#fff;
      text-shadow:0 2px 12px rgba(255,68,170,0.8);
      pointer-events:none;
    `
    badge.textContent = (charDef?.name ?? 'MOMO').toUpperCase()
    this.el.appendChild(badge)

    // Stats bar (LV / HP / Stamina mockup)
    const stats = document.createElement('div')
    stats.style.cssText = `
      position:absolute; top:72px; left:20px; right:20px;
      pointer-events:none;
    `
    stats.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
        <div style="
          background:rgba(0,0,0,0.6);border-radius:8px;padding:4px 10px;
          font-size:0.75rem;color:#fff;font-weight:700;
        ">LV. <span style="font-size:1.1rem;">${this.game.save.get('playerLevel')}</span></div>
        <div style="flex:1;">
          <div style="color:#ff4444;font-size:0.65rem;margin-bottom:2px;">HP</div>
          <div style="height:8px;background:rgba(0,0,0,0.4);border-radius:4px;overflow:hidden;">
            <div style="width:78%;height:100%;background:linear-gradient(90deg,#ff4444,#ff8888);border-radius:4px;"></div>
          </div>
        </div>
      </div>
      <div style="font-size:2.4rem;font-weight:900;color:#fff;
        text-shadow:0 0 20px rgba(255,68,170,0.9);letter-spacing:2px;margin-top:4px;">
        ${(charDef?.name ?? 'MOMO').toUpperCase()}
      </div>
    `
    this.el.appendChild(stats)

    // Bottom nav bar
    const nav = document.createElement('div')
    nav.style.cssText = `
      position:absolute; bottom:0; left:0; right:0; height:64px;
      background:rgba(10,0,30,0.95);border-top:1px solid rgba(255,255,255,0.1);
      display:flex; pointer-events:auto;
    `
    const navItems = [
      { icon: '🏠', label: 'Home', id: 'nav-home' },
      { icon: '⚔️', label: 'Battle', id: 'nav-battle' },
      { icon: '👤', label: 'Characters', id: 'nav-chars', active: true },
      { icon: '🛍️', label: 'Shop', id: 'nav-shop' },
      { icon: '🎰', label: 'Gacha', id: 'nav-gacha' },
    ]
    for (const item of navItems) {
      const btn = document.createElement('button')
      btn.id = item.id
      btn.style.cssText = `
        flex:1; border:none; background:none; cursor:pointer; display:flex;
        flex-direction:column; align-items:center; justify-content:center; gap:2px;
        color:${item.active ? '#8866ff' : '#888'};
        border-top:${item.active ? '2px solid #8866ff' : '2px solid transparent'};
        font-size:0.65rem; letter-spacing:1px;
      `
      btn.innerHTML = `<span style="font-size:1.3rem;">${item.icon}</span>${item.label}`
      nav.appendChild(btn)
    }
    this.el.appendChild(nav)

    // Event listeners
    const back = this.el.querySelector('#cs-back') as HTMLButtonElement
    back.style.pointerEvents = 'auto'
    back.addEventListener('click', () => this.game.state.transition(GameStateId.MENU))

    const tabSkin = this.el.querySelector('#tab-skin') as HTMLButtonElement
    const tabEquip = this.el.querySelector('#tab-equip') as HTMLButtonElement
    tabSkin.addEventListener('click', () => this.setTab('SKIN'))
    tabEquip.addEventListener('click', () => this.setTab('EQUIP'))

    this.el.querySelector('#nav-home')!.addEventListener('click', () => {
      this.game.state.transition(GameStateId.MENU)
    })
    this.el.querySelector('#nav-battle')!.addEventListener('click', () => {
      this.game.state.transition(GameStateId.PLAYING)
    })
  }

  private setTab(tab: Tab): void {
    this.activeTab = tab

    // Style tabs
    const tabSkin = this.el.querySelector('#tab-skin') as HTMLButtonElement | null
    const tabEquip = this.el.querySelector('#tab-equip') as HTMLButtonElement | null
    if (tabSkin && tabEquip) {
      const active = 'background:#8844ff;color:#fff;'
      const inactive = 'background:transparent;color:#888;'
      tabSkin.style.cssText += tab === 'SKIN' ? active : inactive
      tabEquip.style.cssText += tab === 'EQUIP' ? active : inactive
    }

    // Destroy old panels
    this.skinPanel?.destroy()
    this.equipPanel?.destroy()
    this.skinPanel = null
    this.equipPanel = null

    if (tab === 'SKIN') {
      this.skinPanel = new SkinPanel(
        this.el,
        this.game,
        this.currentCharId,
        () => this.character ? this.game.wardrobe.restoreEquipped(this.character) : Promise.resolve(),
      )
    } else {
      this.equipPanel = new EquipPanel(
        this.el,
        this.game,
        this.currentCharId,
        this.character,
      )
    }
  }

  private async loadCharacter(): Promise<void> {
    const def = CHARACTERS.find(c => c.id === this.currentCharId) ?? CHARACTERS[0]
    try {
      const gltf = await loadCharacterGLB(def.modelPath)
      this.character = new CharacterBase(def, gltf)
      this.character.root.position.set(0, -0.5, 0)
      this.scene3d.add(this.character.root)
      await this.game.wardrobe.restoreEquipped(this.character)

      // Update equip panel reference
      if (this.equipPanel) {
        this.equipPanel.setCharacter(this.character)
      }
    } catch {
      // Placeholder capsule if model missing
      const geo = new THREE.CapsuleGeometry(0.45, 1.3, 4, 8)
      const mat = new THREE.MeshStandardMaterial({ color: 0xff88cc })
      const m = new THREE.Mesh(geo, mat)
      m.position.y = 0.15
      this.scene3d.add(m)
    }
  }

  private startRenderLoop(): void {
    const loop = () => {
      this.raf = requestAnimationFrame(loop)
      this.rotY += 0.008
      if (this.character) {
        this.character.root.rotation.y = this.rotY
        this.character.update(0.016)
      }
      this.renderer3d.render(this.scene3d, this.camera3d)
    }
    this.raf = requestAnimationFrame(loop)
  }

  dispose(): void {
    cancelAnimationFrame(this.raf)
    this.skinPanel?.destroy()
    this.equipPanel?.destroy()
    this.character?.dispose()
    this.renderer3d.dispose()
    this.canvas3d.remove()
    this.el.remove()
  }
}
