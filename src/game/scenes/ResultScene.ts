import * as THREE from 'three'
import { BaseScene } from './BaseScene'
import type { Game } from '../Game'
import { GameStateId } from '../GameState'

export class ResultScene extends BaseScene {
  private el: HTMLDivElement | null = null

  constructor(game: Game) {
    super(game)
    this.setupScene()
    this.buildUI()
  }

  private setupScene(): void {
    this.scene.background = new THREE.Color(0x0d0020)
    this.camera.position.set(0, 2, 5)
  }

  private buildUI(): void {
    const score = this.game.save.get('highScore')
    const lastCoins = this.game.save.get('coins')

    const el = document.createElement('div')
    el.style.cssText = `
      position:absolute; inset:0; display:flex; flex-direction:column;
      align-items:center; justify-content:center; gap:16px;
      background:rgba(10,0,30,0.92); backdrop-filter:blur(8px);
    `
    el.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:1rem; color:#cc88ff; letter-spacing:3px; margin-bottom:8px;">RUN COMPLETE</div>
        <div style="font-size:4rem; font-weight:900; color:#fff; text-shadow:0 0 30px #ff44aa;">
          ${score.toLocaleString()}
        </div>
        <div style="color:#ffd700; font-size:1.1rem; margin-top:8px;">🪙 +${lastCoins} coins collected</div>
        <div style="color:#aaa; font-size:0.8rem; margin-top:4px;">High Score</div>
      </div>

      <button id="btn-revive" style="
        background:linear-gradient(135deg,#ffd700,#ff8800); border:none;
        color:#000; font-size:1rem; font-weight:700; padding:14px 40px;
        border-radius:50px; cursor:pointer;
      ">📺 Watch Ad → Revive</button>

      <button id="btn-retry" style="
        background:linear-gradient(135deg,#ff44aa,#8844ff); border:none;
        color:#fff; font-size:1.2rem; font-weight:700; padding:16px 50px;
        border-radius:50px; cursor:pointer;
      ">▶ Play Again</button>

      <div style="display:flex; gap:16px; margin-top:8px;">
        <button id="btn-share" style="
          background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.3);
          color:#fff; font-size:0.9rem; padding:10px 24px; border-radius:50px; cursor:pointer;
        ">📤 Share</button>
        <button id="btn-menu" style="
          background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.3);
          color:#fff; font-size:0.9rem; padding:10px 24px; border-radius:50px; cursor:pointer;
        ">🏠 Menu</button>
      </div>
    `
    this.game.uiRoot.appendChild(el)
    this.el = el

    el.querySelector('#btn-retry')!.addEventListener('click', () => {
      void this.game.ads.maybeShowInterstitial()
      this.game.state.transition(GameStateId.PLAYING)
    })
    el.querySelector('#btn-menu')!.addEventListener('click', () => {
      this.game.state.transition(GameStateId.MENU)
    })
    el.querySelector('#btn-revive')!.addEventListener('click', () => {
      this.game.ads.showRewarded(() => {
        this.game.state.transition(GameStateId.PLAYING)
      })
    })
    el.querySelector('#btn-share')!.addEventListener('click', () => {
      void this.shareScore(score)
    })
  }

  private async shareScore(score: number): Promise<void> {
    const text = `🌟 Corrí ${score.toLocaleString()} metros en Stella Rush! Puedes superarme? #StellaRush #AnimeGame`
    if ('share' in navigator) {
      try {
        await navigator.share({ title: 'Stella Rush', text })
      } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text)
      alert('Score copiado! Compártelo en TikTok o Instagram.')
    }
  }

  update(_delta: number): void {
    this.render()
  }

  override dispose(): void {
    this.el?.remove()
    super.dispose()
  }
}
