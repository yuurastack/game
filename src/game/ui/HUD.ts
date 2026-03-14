import type { Game } from '../Game'
import { GameStateId } from '../GameState'

export class HUD {
  private el: HTMLDivElement
  private scoreEl: HTMLSpanElement
  private coinsEl: HTMLSpanElement
  private removeState: (() => void) | null = null

  constructor(private readonly game: Game) {
    this.el = document.createElement('div')
    this.el.style.cssText = `
      position:absolute; top:0; left:0; right:0; padding:16px 20px;
      display:flex; justify-content:space-between; align-items:flex-start;
      pointer-events:none;
    `
    this.el.innerHTML = `
      <div style="
        background:rgba(0,0,0,0.5); border-radius:12px; padding:8px 16px;
        backdrop-filter:blur(4px);
      ">
        <div style="color:#aaa; font-size:0.7rem; letter-spacing:2px;">SCORE</div>
        <div id="hud-score" style="color:#fff; font-size:1.5rem; font-weight:700;">0</div>
      </div>
      <div style="
        background:rgba(0,0,0,0.5); border-radius:12px; padding:8px 16px;
        backdrop-filter:blur(4px); text-align:right;
      ">
        <div style="color:#ffd700; font-size:1rem; font-weight:700;">
          🪙 <span id="hud-coins">0</span>
        </div>
        <div style="color:#cc88ff; font-size:0.75rem;">
          💎 <span id="hud-gems">${game.save.get('gems')}</span>
        </div>
      </div>
    `
    game.uiRoot.appendChild(this.el)

    this.scoreEl = this.el.querySelector('#hud-score') as HTMLSpanElement
    this.coinsEl = this.el.querySelector('#hud-coins') as HTMLSpanElement

    // Hide HUD when not playing
    this.removeState = game.state.onChange((_, next) => {
      this.el.style.display = next === GameStateId.PLAYING ? 'flex' : 'none'
    })
  }

  update(score: number, coins: number): void {
    this.scoreEl.textContent = score.toLocaleString()
    this.coinsEl.textContent = String(coins)
  }

  dispose(): void {
    this.el.remove()
    this.removeState?.()
  }
}
